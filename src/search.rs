//! Database search modes, pinned to Atuin v18.16.1.
//! SQL construction and ranking adapted from atuin-client database.rs/ordering.rs.
//! Copyright (c) 2021 Ellie Huxtable. MIT; see ../licenses/Atuin-MIT.txt.
use crate::{
    atuin_query::{QueryToken, QueryTokenizer},
    HistoryRow,
};
use rusqlite::{functions::FunctionFlags, Connection};
use sql_builder::{bind::Bind, quote, SqlBuilder};

pub fn register(conn: &Connection) -> rusqlite::Result<()> {
    conn.create_scalar_function(
        "regexp",
        2,
        FunctionFlags::SQLITE_UTF8 | FunctionFlags::SQLITE_DETERMINISTIC,
        |ctx| {
            let regex = ctx.get_or_create_aux(0, |value| {
                regex::Regex::new(value.as_str()?)
                    .map_err(|e| Box::new(e) as Box<dyn std::error::Error + Send + Sync>)
            })?;
            Ok(regex.is_match(ctx.get_raw(1).as_str()?))
        },
    )
}

pub fn valid_regexes(query: &str) -> bool {
    QueryTokenizer::new(query).all(|token| match token {
        QueryToken::Regex(pattern) => regex::Regex::new(pattern).is_ok(),
        _ => true,
    })
}

// Atuin UUIDv7 session IDs store the start time in milliseconds.
fn session_start(id: &str) -> Option<i64> {
    let hex = id.replace('-', "");
    if hex.len() != 32 || !hex.bytes().all(|b| b.is_ascii_hexdigit()) || hex.as_bytes()[12] != b'7'
    {
        return None;
    }
    i64::from_str_radix(&hex[..12], 16)
        .ok()?
        .checked_mul(1_000_000)
}

fn escape_like(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for ch in input.chars() {
        if matches!(ch, '\\' | '%' | '_') {
            out.push('\\');
        }
        out.push(ch);
    }
    out
}

fn sql_cmp_op(op: &str) -> Option<&'static str> {
    match op {
        "eq" => Some("="),
        "neq" => Some("!="),
        "gt" => Some(">"),
        "gte" => Some(">="),
        "lt" => Some("<"),
        "lte" => Some("<="),
        _ => None,
    }
}

fn quote_ident(col: &str) -> String {
    format!("\"{}\"", col.replace('"', "\"\""))
}

fn apply_filter_rule(
    sql: &mut SqlBuilder,
    rule: &crate::FilterRule,
    valid_columns: &[String],
) {
    match rule.field.as_str() {
        "multiline" => match rule.value.as_str() {
            "true" | "1" | "" => {
                sql.and_where("instr(command, char(10)) > 0");
            }
            "false" | "0" => {
                sql.and_where("instr(command, char(10)) = 0");
            }
            _ => {}
        },
        "time_last" => {
            if let Ok(secs) = rule.value.parse::<i64>() {
                if secs > 0 {
                    let now_ns = std::time::SystemTime::now()
                        .duration_since(std::time::UNIX_EPOCH)
                        .map(|d| d.as_nanos() as i64)
                        .unwrap_or(0);
                    let cutoff = now_ns.saturating_sub(secs.saturating_mul(1_000_000_000));
                    sql.and_where(format!("timestamp >= {cutoff}"));
                }
            }
        }
        "length" => {
            if let (Some(op), Ok(n)) = (sql_cmp_op(&rule.op), rule.value.parse::<i64>()) {
                sql.and_where(format!("length(command) {op} {n}"));
            }
        }
        field => {
            if !valid_columns.iter().any(|c| c == field) {
                return;
            }
            let col = quote_ident(field);
            let is_numeric_col = matches!(field, "timestamp" | "duration" | "exit" | "deleted_at");
            match rule.op.as_str() {
                "is_null" => {
                    if is_numeric_col {
                        sql.and_where(format!("{col} IS NULL"));
                    } else {
                        sql.and_where(format!("({col} IS NULL OR {col} = '')"));
                    }
                }
                "is_not_null" => {
                    if is_numeric_col {
                        sql.and_where(format!("{col} IS NOT NULL"));
                    } else {
                        sql.and_where(format!("({col} IS NOT NULL AND {col} != '')"));
                    }
                }
                "contains" => {
                    let pattern = format!("%{}%", escape_like(&rule.value));
                    sql.and_where(format!("{col} LIKE {} ESCAPE '\\'", quote(pattern)));
                }
                "not_contains" => {
                    let pattern = format!("%{}%", escape_like(&rule.value));
                    sql.and_where(format!(
                        "({col} IS NULL OR {col} NOT LIKE {} ESCAPE '\\')",
                        quote(pattern)
                    ));
                }
                "prefix" => {
                    let pattern = format!("{}%", escape_like(&rule.value));
                    sql.and_where(format!("{col} LIKE {} ESCAPE '\\'", quote(pattern)));
                }
                op => {
                    let Some(sql_op) = sql_cmp_op(op) else {
                        return;
                    };
                    if is_numeric_col {
                        if let Ok(n) = rule.value.parse::<i64>() {
                            if op == "neq" {
                                sql.and_where(format!("({col} IS NULL OR {col} != {n})"));
                            } else {
                                sql.and_where(format!("{col} {sql_op} {n}"));
                            }
                        }
                    } else if op == "neq" {
                        sql.and_where(format!(
                            "({col} IS NULL OR {col} != {})",
                            quote(&rule.value)
                        ));
                    } else {
                        sql.and_where(format!("{col} {sql_op} {}", quote(&rule.value)));
                    }
                }
            }
        }
    }
}

pub fn query(
    q: &crate::ListQuery,
    relevance: bool,
    has_author: bool,
    filters: &[crate::FilterRule],
    valid_columns: &[String],
) -> String {
    use crate::{FilterMode, SearchMode};
    let query = &q.q;
    let mut sql = SqlBuilder::select_from("history");
    sql.field("history.*");
    if relevance {
        sql.order_desc("timestamp");
        sql.group_by("command").having("max(timestamp)").limit(200);
    }
    let mut regexes = Vec::new();
    let mut is_or = false;
    if q.mode == SearchMode::Prefix {
        sql.and_where_like_left("command", query.replace('*', "%"));
    } else {
        for token in QueryTokenizer::new(query) {
            // TODO smart case mode could be made configurable like in fzf
            let (is_glob, glob) = if token.has_uppercase() {
                (true, "*")
            } else {
                (false, "%")
            };
            let param = match token {
                QueryToken::Regex(r) => {
                    regexes.push(String::from(r));
                    continue;
                }
                QueryToken::Or => {
                    if !is_or {
                        is_or = true;
                        continue;
                    } else {
                        format!("{glob}|{glob}")
                    }
                }
                QueryToken::MatchStart(term, _) => {
                    format!("{term}{glob}")
                }
                QueryToken::MatchEnd(term, _) => {
                    format!("{glob}{term}")
                }
                QueryToken::MatchFull(term, _) => {
                    format!("{glob}{term}{glob}")
                }
                QueryToken::Match(term, _) if q.mode == SearchMode::FullText => {
                    format!("{glob}{term}{glob}")
                }
                QueryToken::Match(term, _) => term.split("").collect::<Vec<_>>().join(glob),
            };

            let op = if is_glob { "GLOB" } else { "LIKE" };
            let inverse = if token.is_inverse() { "NOT " } else { "" };
            let condition = format!("command {inverse}{op} {}", quote(param));
            if is_or {
                sql.or_where(condition);
            } else {
                sql.and_where(condition);
            }
            is_or = false;
        }
    }
    match q.filter {
        FilterMode::Global => &mut sql,
        FilterMode::Host => sql.and_where_eq("lower(hostname)", quote(q.context.to_lowercase())),
        FilterMode::Session | FilterMode::SessionPreload => {
            sql.and_where_eq("session", quote(&q.context));
            if matches!(q.filter, FilterMode::SessionPreload) {
                if let Some(start) = session_start(&q.context) {
                    sql.or_where_lt("timestamp", start);
                }
            }
            &mut sql
        }
        FilterMode::Directory => sql.and_where_eq("cwd", quote(&q.context)),
        FilterMode::Workspace => sql.and_where_like_left("cwd", &q.context),
    };
    if let Some(n) = q.min_length {
        sql.and_where(format!("length(command) > {n}"));
    }
    if let Some(n) = q.after {
        sql.and_where(format!("timestamp >= {n}"));
    }
    if let Some(n) = q.before {
        sql.and_where(format!("timestamp < {n}"));
    }
    for regex in regexes {
        sql.and_where("command regexp ?".bind(&regex));
    }
    if relevance {
        // Atuin's interactive engine uses $all-user, including hostname fallback.
        let author = "CASE WHEN instr(hostname, ':') > 0 THEN substr(hostname, instr(hostname, ':') + 1) ELSE hostname END";
        let author = if has_author {
            format!("CASE WHEN author IS NULL OR trim(author) = '' THEN {author} ELSE author END")
        } else {
            author.to_owned()
        };
        sql.and_where(format!(
            "{author} NOT IN ('claude-code', 'codex', 'copilot', 'pi')"
        ));
    }
    sql.and_where_is_null("deleted_at");
    if q.multiline {
        sql.and_where("instr(command, char(10)) > 0");
    }
    for rule in filters {
        apply_filter_rule(&mut sql, rule, valid_columns);
    }
    sql.sql().expect("valid static SQL structure")
}

pub fn reorder(query: &str, rows: &mut [HistoryRow]) {
    // Keep upstream's raw-query scoring, case sensitivity and fallback score.
    // Do not strip operators/spaces: that would change v18.16.1 ordering.
    let query = query.chars().collect();
    let count = rows.len();
    rows.sort_by_cached_key(|row| {
        let (from, to) =
            minspan::minspan::span(&query, &row.command.chars().collect()).unwrap_or((0, count));
        1 + to - from
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{list_history, AppState, ListQuery, SortOrder};
    use axum::{
        extract::{Query, State},
        Json,
    };
    use rusqlite::params;
    use std::sync::{Arc, Mutex};

    fn database() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        register(&conn).unwrap();
        conn.execute_batch(
            "CREATE TABLE history (
            id TEXT, timestamp INTEGER, duration INTEGER DEFAULT 0, exit INTEGER DEFAULT 0,
            command TEXT, cwd TEXT DEFAULT '', hostname TEXT DEFAULT 'host:user',
            author TEXT, deleted_at INTEGER
        )",
        )
        .unwrap();
        conn
    }

    fn insert(conn: &Connection, id: i64, command: &str) {
        conn.execute(
            "INSERT INTO history(id,timestamp,command) VALUES (?,?,?)",
            params![id.to_string(), id, command],
        )
        .unwrap();
    }

    #[test]
    fn database_modes_and_filters() {
        use crate::{FilterMode, SearchMode};
        let conn = database();
        conn.execute_batch("ALTER TABLE history ADD COLUMN session TEXT DEFAULT 'abc'")
            .unwrap();
        insert(&conn, 1, "g i t");
        insert(&conn, 2, "sudo git");
        insert(&conn, 3, "git 你好");
        conn.execute("UPDATE history SET cwd='/repo/src' WHERE id='3'", [])
            .unwrap();
        let mut q = ListQuery {
            q: "git".into(),
            mode: SearchMode::FullText,
            ..Default::default()
        };
        let ids = |q: &ListQuery| {
            conn.prepare(&query(q, true, true, &[], &[]))
                .unwrap()
                .query_map([], crate::row_to_history)
                .unwrap()
                .map(|r| {
                    let row = r.unwrap();
                    assert_eq!(row.extra["session"], "abc");
                    row.id
                })
                .collect::<Vec<_>>()
        };
        assert_eq!(ids(&q), ["3", "2"]);
        q.mode = SearchMode::Prefix;
        q.q = "g*t".into();
        assert_eq!(ids(&q), ["3", "1"]);
        q.mode = SearchMode::Fuzzy;
        q.q = "git".into();
        q.after = Some(2);
        q.before = Some(3);
        assert_eq!(ids(&q), ["2"]);
        q.before = None;
        q.min_length = Some(6);
        assert_eq!(ids(&q), ["2"]);
        q.min_length = None;
        for (filter, context, expected) in [
            (FilterMode::Host, "HOST:USER", vec!["3", "2"]),
            (FilterMode::Directory, "/repo", vec![]),
            (FilterMode::Workspace, "/repo", vec!["3"]),
            (FilterMode::Session, "other", vec![]),
            (
                FilterMode::SessionPreload,
                "00000000-0001-7000-8000-000000000000",
                vec!["3", "2"],
            ),
            (FilterMode::SessionPreload, "other", vec![]),
        ] {
            q.filter = filter;
            q.context = context.into();
            assert_eq!(ids(&q), expected);
        }
    }

    fn matches(input: &str, command: &str) -> bool {
        let conn = database();
        insert(&conn, 1, command);
        let result = conn
            .prepare(&query(
                &ListQuery {
                    q: input.into(),
                    ..Default::default()
                },
                true,
                true,
                &[],
                &[],
            ))
            .unwrap()
            .query_map([], crate::row_to_history)
            .unwrap()
            .count()
            == 1;
        result
    }

    #[test]
    fn cli_query_syntax() {
        for (q, cmd, expected) in [
            ("A B C", "A yy B yxxx C lyy", true),
            ("A B C", "C xxx A yy B", true),
            ("ABC", "A yy B yxxx C", true),
            ("ABC", "C xxx B yy A", false),
            ("git", "GIT status", true),
            ("Git", "git status", false),
            ("你好", "echo 你 好", true),
            ("'git", "g i t", false),
            ("^git", "sudo git status", false),
            ("log$", "git log", true),
            ("!^sudo", "sudo git log", false),
            ("!log$", "git log", false),
            ("!git", "g i t", false), // upstream negation is fuzzy unless quoted
            ("!'git", "g i t", true),
            ("r/^git (log|status)$/", "git status", true),
            ("r/^git (log|status)$/", "sudo git status", false),
            ("r/git / !push", "git status", true),
            ("'a_b", "axb", true), // upstream SQL wildcards
            ("'a%b", "axxxb", true),
            ("'A?B", "AxB", true), // uppercase uses GLOB
            ("'it's", "echo it's fine", true),
            ("';DROP", "ordinary", false),
            ("", "anything", true),
        ] {
            assert_eq!(matches(q, cmd), expected, "query={q:?}, command={cmd:?}");
        }
        assert!(!valid_regexes("r/[/"));
    }

    async fn request(
        state: &AppState,
        q: &str,
        sort: SortOrder,
        offset: i64,
        limit: i64,
    ) -> crate::ListResp {
        let Json(result) = list_history(
            State(state.clone()),
            Query(ListQuery {
                q: q.into(),
                sort,
                offset,
                limit,
                multiline: false,
                ..Default::default()
            }),
        )
        .await
        .unwrap();
        result
    }

    #[tokio::test]
    async fn relevance_ranks_before_pagination_and_time_keeps_duplicates() {
        let conn = database();
        insert(&conn, 1, "sshuttle -r u1 pc");
        insert(&conn, 2, "ssh -p 28022 u1 pc");
        insert(&conn, 3, "ssh -p 28022 u1 pc");
        let state = AppState {
            conn: Arc::new(Mutex::new(conn)),
            db_path: std::path::PathBuf::new(),
        };
        let first = request(&state, "ssh u1 pc", SortOrder::Relevance, 0, 1).await;
        assert_eq!(first.total, 2);
        assert_eq!(first.rows[0].id, "1");
        let second = request(&state, "ssh u1 pc", SortOrder::Relevance, 1, 1).await;
        assert_eq!(second.rows[0].id, "3");
        let time = request(&state, "ssh u1 pc", SortOrder::Time, 0, 50).await;
        assert_eq!(time.total, 3);
        assert_eq!(
            time.rows.iter().map(|r| r.id.as_str()).collect::<Vec<_>>(),
            ["3", "2", "1"]
        );
        let invalid = request(&state, "r/[/", SortOrder::Relevance, 0, 50).await;
        assert_eq!(invalid.total, 0);
    }

    #[tokio::test]
    async fn cli_window_filters_and_empty_search() {
        let conn = database();
        insert(&conn, 1, "git");
        for id in 2..=205 {
            insert(&conn, id, &format!("git command {id}"));
        }
        conn.execute("UPDATE history SET author='codex' WHERE id='205'", [])
            .unwrap();
        conn.execute("UPDATE history SET deleted_at=1 WHERE id='204'", [])
            .unwrap();
        conn.execute(
            "UPDATE history SET hostname='host:claude-code' WHERE id='203'",
            [],
        )
        .unwrap();
        let state = AppState {
            conn: Arc::new(Mutex::new(conn)),
            db_path: std::path::PathBuf::new(),
        };
        let relevance = request(&state, "git", SortOrder::Relevance, 0, 500).await;
        assert_eq!(relevance.total, 200);
        assert!(!relevance
            .rows
            .iter()
            .any(|r| ["1", "203", "204", "205"].contains(&r.id.as_str())));
        let empty = request(&state, "", SortOrder::Relevance, 0, 1).await;
        assert_eq!(empty.rows[0].id, "202");
        let time = request(&state, "git", SortOrder::Time, 0, 500).await;
        assert_eq!(time.total, 204);
        assert_eq!(time.rows[0].id, "205");
    }

    #[test]
    fn ranking_keeps_upstream_raw_query_fallback_and_stable_ties() {
        let conn = database();
        for (id, command) in [(1, "GIT"), (2, "git"), (3, "g i t")] {
            insert(&conn, id, command);
        }
        let mut stmt = conn
            .prepare(&query(
                &ListQuery {
                    q: "git".into(),
                    ..Default::default()
                },
                true,
                true,
                &[],
                &[],
            ))
            .unwrap();
        let mut rows = stmt
            .query_map([], crate::row_to_history)
            .unwrap()
            .collect::<Result<Vec<_>, _>>()
            .unwrap();
        reorder("git", &mut rows);
        assert_eq!(
            rows.iter().map(|r| r.id.as_str()).collect::<Vec<_>>(),
            ["2", "1", "3"]
        );
    }

    #[test]
    fn structured_filter_rules_apply_sql_safely() {
        let conn = database();
        conn.execute(
            "INSERT INTO history(id,timestamp,duration,exit,command,cwd) VALUES (?,?,?,?,?,?)",
            params!["1", 100, 50, 0, "echo hi", "/home/u1"],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO history(id,timestamp,duration,exit,command,cwd) VALUES (?,?,?,?,?,?)",
            params!["2", 200, 500, 1, "echo line1\nline2", "/home/u1/code"],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO history(id,timestamp,duration,exit,command,cwd) VALUES (?,?,?,?,?,?)",
            params!["3", 300, 1500, 2, "git status", "/tmp/work"],
        )
        .unwrap();
        let valid_cols: Vec<String> = [
            "id",
            "timestamp",
            "duration",
            "exit",
            "command",
            "cwd",
            "hostname",
            "author",
            "deleted_at",
        ]
        .into_iter()
        .map(str::to_owned)
        .collect();

        let run = |rules: Vec<crate::FilterRule>| -> Vec<String> {
            let sql = query(&ListQuery::default(), false, true, &rules, &valid_cols);
            conn.prepare(&sql)
                .unwrap()
                .query_map([], crate::row_to_history)
                .unwrap()
                .map(|r| r.unwrap().id)
                .collect()
        };

        assert_eq!(
            run(vec![crate::FilterRule {
                field: "multiline".into(),
                op: "is".into(),
                value: "true".into(),
            }]),
            vec!["2"]
        );
        assert_eq!(
            run(vec![
                crate::FilterRule {
                    field: "exit".into(),
                    op: "gte".into(),
                    value: "1".into(),
                },
                crate::FilterRule {
                    field: "cwd".into(),
                    op: "prefix".into(),
                    value: "/home/u1".into(),
                },
            ]),
            vec!["2"]
        );
        assert_eq!(
            run(vec![
                crate::FilterRule {
                    field: "length".into(),
                    op: "gte".into(),
                    value: "10".into(),
                },
                crate::FilterRule {
                    field: "timestamp".into(),
                    op: "lte".into(),
                    value: "250".into(),
                },
            ]),
            vec!["2"]
        );
        // Unknown / injected field name is ignored safely.
        assert_eq!(
            run(vec![crate::FilterRule {
                field: "1=1; DROP TABLE history; --".into(),
                op: "eq".into(),
                value: "x".into(),
            }])
            .len(),
            3
        );
    }
}
