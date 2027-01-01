use std::collections::{HashMap, HashSet};
use crate::{digest::{archive_digest, scope_digest, Hasher}, model::*};

pub struct RollupIndex {
    pub(crate) scope: Scope, pub(crate) archive: Digest, pub(crate) digest: Digest,
    pub(crate) records: Vec<EntryMeta>, pub(crate) eligible: Vec<usize>,
}
impl RollupIndex {
    /// `expected_archive` must come from the trusted adapter's immutable snapshot,
    /// not be recomputed from an untrusted response. Source bytes never enter here.
    pub fn new(scope: Scope, archive_revision: Digest, expected_archive: Digest,
        expected_records: usize, records: Vec<EntryMeta>) -> Result<Self, RollupError> {
        if !scope_valid(&scope) || !valid_digest(archive_revision) || !valid_digest(expected_archive) { return Err(RollupError::InvalidScope); }
        if expected_records > MAX_RECORDS || records.len() > MAX_RECORDS { return Err(RollupError::Oversized); }
        if records.len() != expected_records { return Err(RollupError::MissingRecord); }
        let owner_scope = scope_digest(&scope);
        let mut ids = HashSet::new();
        let mut metadata_bytes = 0usize;
        let mut runs: HashMap<&str, (Digest, usize, bool, bool)> = HashMap::new();
        for (i, r) in records.iter().enumerate() {
            if !valid_id(&r.id) || !valid_id(&r.revision_ref) || !valid_digest(r.original_digest) || !valid_digest(r.revision) { return Err(RollupError::InvalidIdentity); }
            if !ids.insert(r.id.as_str()) { return Err(RollupError::DuplicateRecord); }
            if r.ordinal != i { return Err(RollupError::MissingRecord); }
            if r.scope != owner_scope { return Err(RollupError::WrongScope); }
            if r.evidence.len() > MAX_EVIDENCE { return Err(RollupError::Oversized); }
            metadata_bytes = metadata_bytes.checked_add(192+r.id.len()+r.revision_ref.len()).ok_or(RollupError::Oversized)?;
            let mut evidence_ids = HashSet::new();
            for e in &r.evidence {
                if !valid_id(&e.id) || !valid_digest(e.digest) { return Err(RollupError::InvalidIdentity); }
                metadata_bytes = metadata_bytes.checked_add(128+e.id.len()).ok_or(RollupError::Oversized)?;
                if !evidence_ids.insert(e.id.as_str()) { return Err(RollupError::DuplicateRecord); }
                if e.scope != owner_scope { return Err(RollupError::WrongScope); }
                if e.revision != r.revision { return Err(RollupError::WrongRevision); }
            }
            if r.outcome == Outcome::Verified && r.evidence.is_empty() { return Err(RollupError::MissingEvidence); }
            if let Some(run) = &r.run {
                if !valid_id(&run.id) || run.revision != r.revision { return Err(RollupError::WrongRevision); }
                metadata_bytes = metadata_bytes.checked_add(96+run.id.len()).ok_or(RollupError::Oversized)?;
                let entry = runs.entry(&run.id).or_insert((run.revision, i, false, false));
                if entry.0 != run.revision { return Err(RollupError::WrongRevision); }
                entry.1 = i;
                entry.2 = run.phase == RunPhase::Compile && matches!(r.outcome, Outcome::Verified | Outcome::Failed | Outcome::Stopped);
                if entry.2 {
                    if r.outcome == Outcome::Verified && !r.evidence.iter().any(|e| e.kind == EvidenceKind::Compiler) { return Err(RollupError::MissingEvidence); }
                }
                if matches!(r.outcome, Outcome::Waiting | Outcome::Review | Outcome::Draft) { entry.3 = true; }
            }
            if metadata_bytes > MAX_INDEX_BYTES { return Err(RollupError::Oversized); }
        }
        if archive_digest(&scope, archive_revision, &records) != expected_archive { return Err(RollupError::InvalidArchive); }
        let threshold = match scope.kind { WorkspaceKind::Protected=>PROTECTED_THRESHOLD, WorkspaceKind::Site=>SITE_THRESHOLD };
        let end = if records.len() >= threshold { records.len().saturating_sub(RETAIN_RECENT) } else { 0 };
        let eligible: Vec<usize> = records.iter().take(end).filter(|record| {
            if let Some(run) = &record.run {
                let (_, last, terminal, pending_review) = runs[run.id.as_str()];
                // A run with a terminal compile can archive historical running/leaf states together.
                terminal && last < end && !pending_review
            } else { record.outcome.eligible() }
        }).map(|r|r.ordinal).collect();
        let mut h = Hasher::new("ourstudio.chat-rollup.index.v1");
        h.digest(expected_archive); h.digest(owner_scope); h.number(eligible.len());
        for i in &eligible { h.number(*i); }
        let digest=h.finish();
        Ok(Self { scope, archive:expected_archive, digest, records, eligible })
    }
    pub fn index_digest(&self) -> Digest { self.digest }
    pub fn historical_count(&self) -> usize { self.eligible.len() }
    pub fn total_pages(&self) -> usize { self.eligible.len().div_ceil(PAGE_SIZE) }
    pub fn plan(&self, cursor: Cursor) -> Result<PagePlan, RollupError> {
        if cursor.index_digest != self.digest { return Err(RollupError::StaleCursor); }
        if cursor.page >= self.total_pages() { return Err(RollupError::InvalidPage); }
        let start = cursor.page * PAGE_SIZE;
        let references = self.eligible[start..(start+PAGE_SIZE).min(self.eligible.len())].iter().map(|i| {
            let r=&self.records[*i]; EntryReference { ordinal:r.ordinal, id:r.id.clone(), original_digest:r.original_digest }
        }).collect();
        Ok(PagePlan { scope:scope_digest(&self.scope), archive:self.archive, index_digest:self.digest, page:cursor.page,
            total_pages:self.total_pages(), historical_count:self.historical_count(), references })
    }
}
