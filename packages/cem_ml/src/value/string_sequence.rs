//! Ordered string references at the explicit browser control-value boundary.
//! CEMV owns transport; neither DOM text nor a JSON document is a value codec.
use super::artifact::{CemValueArtifactLimits, CemValueGraph, CemValueRecord};

/// Construct one reference, including for an empty selection. Validate UTF-16
/// before allocation/encoding so lone surrogates cannot become replacement text.
pub fn encode_utf16(
    values: &[&[u16]],
    limits: &CemValueArtifactLimits,
    check: &mut impl FnMut() -> Result<(), String>,
) -> Result<Vec<u8>, String> {
    check()?;
    if limits.max_bytes == 0 || limits.max_values == 0 || limits.max_depth == 0 {
        return Err("Native CEM artifact limits must be positive".into());
    }
    if values.len() >= limits.max_values || values.len() >= u32::MAX as usize {
        return Err("Native CEM string sequence count limit exceeded".into());
    }
    let mut bytes = 0usize;
    // Bound the complete source and decoded text before allocating the graph.
    for value in values {
        check()?;
        if value.len() > limits.max_bytes / 2 {
            return Err("Native CEM string sequence input byte limit exceeded".into());
        }
        for (index, character) in char::decode_utf16(value.iter().copied()).enumerate() {
            if index % 256 == 0 {
                check()?;
            }
            let character = character.map_err(|_| "Invalid UTF-16 string sequence member")?;
            bytes = bytes
                .checked_add(character.len_utf8())
                .ok_or("Native CEM string sequence byte overflow")?;
            if bytes > limits.max_bytes {
                return Err("Native CEM string sequence byte limit exceeded".into());
            }
        }
    }
    let mut records = Vec::with_capacity(values.len() + 1);
    records.push(CemValueRecord {
        kind: "reference".into(),
        datatype: String::new(),
        targets: (1..=values.len() as u32).collect(),
        ..Default::default()
    });
    for value in values {
        check()?;
        // Immutable borrowed input was validated above; retain cancellation during copying.
        let mut lexical = String::new();
        for (index, character) in char::decode_utf16(value.iter().copied()).enumerate() {
            if index % 256 == 0 {
                check()?;
            }
            lexical.push(character.map_err(|_| "Invalid UTF-16 string sequence member")?);
        }
        records.push(CemValueRecord {
            lexical,
            ..Default::default()
        });
    }
    CemValueGraph {
        roots: vec![0],
        records,
    }
    .encode_with_check(limits, check)
}

/// Validate an entire artifact and extract a strict string reference. An optional
/// wrapper is an exact unqualified native attribute, never its lexical projection.
/// The owned result is published only on success; no partial sequence escapes.
pub fn decode_strings(
    bytes: &[u8],
    index: usize,
    attribute: Option<&str>,
    limits: &CemValueArtifactLimits,
    check: &mut impl FnMut() -> Result<(), String>,
) -> Result<Vec<String>, String> {
    let graph = CemValueGraph::decode_with_check(bytes, limits, check)?;
    graph_strings(&graph, index, attribute, limits, check)
}

/// Reuse an already decoded, integrity-checked checkpoint graph.
pub(crate) fn graph_strings(
    graph: &CemValueGraph,
    index: usize,
    attribute: Option<&str>,
    limits: &CemValueArtifactLimits,
    check: &mut impl FnMut() -> Result<(), String>,
) -> Result<Vec<String>, String> {
    let mut root = *graph
        .roots
        .get(index)
        .ok_or("Unknown native CEM root index")?;
    if let Some(name) = attribute {
        let record = &graph.records[root as usize];
        if name.is_empty()
            || record.kind != "attribute"
            || record.name != name
            || !record.namespace.is_empty()
            || !record.has_native_content()
            || record.values.len() != 1
        {
            return Err("Native string sequence attribute does not match its binding".into());
        }
        root = record.values[0];
    }
    if graph.records[root as usize].kind != "reference" {
        return Err("A native string sequence reference is required".into());
    }
    let mut pending = vec![(root, 0usize)];
    let mut values = Vec::new();
    let mut visits = 0usize;
    let mut output_bytes = 0usize;
    while let Some((id, depth)) = pending.pop() {
        check()?;
        visits += 1;
        if visits > limits.max_values || depth > limits.max_depth {
            return Err("Native string sequence expansion limit exceeded".into());
        }
        let record = &graph.records[id as usize];
        match record.kind.as_str() {
            "reference" => pending.extend(
                record
                    .targets
                    .iter()
                    .rev()
                    .map(|&target| (target, depth + 1)),
            ),
            "atomic" if record.datatype == "string" => {
                output_bytes = output_bytes
                    .checked_add(record.lexical.len())
                    .ok_or("Native string sequence byte overflow")?;
                if output_bytes > limits.max_bytes {
                    return Err("Native string sequence output byte limit exceeded".into());
                }
                values.push(record.lexical.clone());
            }
            _ => return Err("Native string sequence members must be atomic strings".into()),
        }
    }
    check()?;
    Ok(values)
}

/// Flat UTF-16 boundary with explicit member lengths, without JSON string conversion.
pub fn encode_utf16_segments(
    units: &[u16],
    lengths: &[u32],
    limits: &CemValueArtifactLimits,
    check: &mut impl FnMut() -> Result<(), String>,
) -> Result<Vec<u8>, String> {
    check()?;
    if lengths.len() >= limits.max_values || units.len() > limits.max_bytes / 2 {
        return Err("Native CEM string capture input limit exceeded".into());
    }
    let mut offset = 0usize;
    let mut members = Vec::with_capacity(lengths.len());
    for &length in lengths {
        check()?;
        let end = offset
            .checked_add(length as usize)
            .ok_or("Native CEM string capture length overflow")?;
        members.push(
            units
                .get(offset..end)
                .ok_or("Native CEM string capture length mismatch")?,
        );
        offset = end;
    }
    if offset != units.len() {
        return Err("Native CEM string capture trailing units".into());
    }
    encode_utf16(&members, limits, check)
}
