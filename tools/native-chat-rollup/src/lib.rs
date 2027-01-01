#![forbid(unsafe_code)]
//! Owner-local CPU leaf. No filesystem, network, process, SDK, authorization,
//! or persistence API. The trusted adapter must independently authenticate the
//! foreground owner and pin the archive snapshot before calling this library.
mod digest;
mod index;
mod model;
mod page;
pub use digest::{archive_digest, original_digest, scope_digest};
pub use index::RollupIndex;
pub use model::*;
pub use page::{build_page, build_reconstruction};
