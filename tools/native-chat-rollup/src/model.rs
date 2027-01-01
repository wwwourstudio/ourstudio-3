use std::fmt;

pub const MAX_RECORDS: usize = 10_000;
pub const MAX_INDEX_BYTES: usize = 8 * 1024 * 1024;
pub const PAGE_SIZE: usize = 10;
pub const RETAIN_RECENT: usize = 24;
pub const PROTECTED_THRESHOLD: usize = 40;
pub const SITE_THRESHOLD: usize = 80;
pub const MAX_ENTRY_BYTES: usize = 16_384;
pub const MAX_PAGE_BYTES: usize = 96_000;
pub const MAX_EVIDENCE: usize = 16;
pub const MAX_REQUIREMENTS: usize = 32;

#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)]
pub struct Digest(pub [u8; 32]);
impl fmt::Display for Digest {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        for byte in self.0 { write!(f, "{byte:02x}")?; }
        Ok(())
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum WorkspaceKind { Protected, Site }
#[derive(Clone, PartialEq, Eq)]
pub struct Scope {
    /// SHA-256 of owner identity, not a credential or raw UID.
    pub owner: Digest,
    /// Stable project ID. The adapter, not this leaf, controls authorization.
    pub project: String,
    pub kind: WorkspaceKind,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Outcome { Historical, Verified, Failed, Stopped, Running, Waiting, Review, Draft, Planned }
impl Outcome {
    pub(crate) fn eligible(self) -> bool {
        matches!(self, Self::Historical | Self::Verified | Self::Failed | Self::Stopped)
    }
    pub(crate) fn label(self) -> &'static str {
        match self {
            Self::Historical => "Historical conversation; unverified",
            Self::Verified => "Recorded verification reference; not a release approval",
            Self::Failed => "Recorded failure", Self::Stopped => "Recorded stop",
            Self::Running => "Running", Self::Waiting => "Waiting", Self::Review => "Review pending",
            Self::Draft => "Draft", Self::Planned => "Planned",
        }
    }
}
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum RunPhase { Request, Leaf, Assembly, Compile }
#[derive(Clone, PartialEq, Eq)]
pub struct RunRef { pub id: String, pub phase: RunPhase, pub revision: Digest }
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum EvidenceKind { Worker, Compiler, ReplayedBuild, Graph, Version, Diagnostic }
#[derive(Clone, PartialEq, Eq)]
pub struct EvidenceRef {
    pub id: String, pub digest: Digest, pub scope: Digest, pub revision: Digest, pub kind: EvidenceKind,
}
/// Metadata-only. The original text stays in the authoritative archive.
#[derive(Clone, PartialEq, Eq)]
pub struct EntryMeta {
    pub ordinal: usize, pub id: String, pub scope: Digest,
    pub original_digest: Digest, pub outcome: Outcome, pub run: Option<RunRef>,
    pub revision: Digest, pub revision_ref: String, pub evidence: Vec<EvidenceRef>,
}
#[derive(Clone, PartialEq, Eq)]
pub struct OriginalEntry {
    pub ordinal: usize, pub id: String, pub scope: Digest,
    pub actor: String, pub request: String, pub reply: String, pub requirements: Vec<String>,
}
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct Cursor { pub index_digest: Digest, pub page: usize }
#[derive(Clone, PartialEq, Eq)]
pub struct EntryReference { pub ordinal: usize, pub id: String, pub original_digest: Digest }
#[derive(Clone, PartialEq, Eq)]
pub struct PagePlan {
    pub scope: Digest, pub archive: Digest, pub index_digest: Digest, pub page: usize,
    pub total_pages: usize, pub historical_count: usize, pub references: Vec<EntryReference>,
}
#[derive(Clone, PartialEq, Eq)]
pub struct SummaryEntry {
    pub ordinal: usize, pub id: String, pub original_digest: Digest,
    pub actor: String, pub request_excerpt: String, pub reply_excerpt: String,
    pub recorded_outcome: &'static str, pub revision: Digest, pub revision_ref: String, pub evidence: Vec<EvidenceRef>,
}
#[derive(Clone, PartialEq, Eq)]
pub struct RollupPage {
    pub plan: PagePlan, pub rows: Vec<SummaryEntry>,
    pub content_digest: Digest, pub production_authorized: bool,
}
#[derive(Clone, PartialEq, Eq)]
pub struct ReconstructionPrompt {
    pub plan: PagePlan, pub text: String, pub content_digest: Digest, pub production_authorized: bool,
}
/// Never include raw records or user's identifiers in error diagnostics.
#[derive(Debug, Copy, Clone, PartialEq, Eq)]
pub enum RollupError {
    InvalidScope, InvalidIdentity, Oversized, MissingRecord, DuplicateRecord,
    WrongScope, WrongRevision, MissingEvidence, InvalidArchive, StaleCursor,
    InvalidPage, InvalidOriginal,
}
pub(crate) fn valid_id(value: &str) -> bool {
    !value.is_empty() && value.len() <= 200 && value.bytes().all(|b| b.is_ascii_alphanumeric() || b"-_.:@/".contains(&b))
}
pub(crate) fn valid_digest(value: Digest) -> bool { value.0.iter().any(|b| *b != 0) }
pub(crate) fn scope_valid(scope: &Scope) -> bool {
    valid_digest(scope.owner) && valid_id(&scope.project) &&
        ((scope.kind == WorkspaceKind::Protected) == (scope.project == "system:ourstudio"))
}
