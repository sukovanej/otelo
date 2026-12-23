pub const SECRET_VARIABLE: &str = "OTELO_SECRET";

#[must_use]
pub fn read_secret_variable() -> Option<String> {
    std::env::var(SECRET_VARIABLE)
        .ok()
        .map(|secret| secret.trim().to_owned())
        .filter(|secret| !secret.is_empty())
}
