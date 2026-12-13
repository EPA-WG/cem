use cem_ml::value::{
    artifact::{CemValueArtifactLimits, CemValueGraph, CemValueRecord},
    string_sequence::{decode_strings, encode_utf16},
};

fn limits() -> CemValueArtifactLimits {
    CemValueArtifactLimits::default()
}
fn encode(values: &[&str]) -> Vec<u8> {
    let units: Vec<Vec<u16>> = values.iter().map(|s| s.encode_utf16().collect()).collect();
    encode_utf16(
        &units.iter().map(Vec::as_slice).collect::<Vec<_>>(),
        &limits(),
        &mut || Ok(()),
    )
    .unwrap()
}
fn read(bytes: &[u8]) -> Vec<String> {
    decode_strings(bytes, 0, None, &limits(), &mut || Ok(())).unwrap()
}
fn reference(targets: Vec<u32>) -> CemValueRecord {
    CemValueRecord {
        kind: "reference".into(),
        targets,
        ..Default::default()
    }
}
fn atom(value: &str) -> CemValueRecord {
    CemValueRecord {
        lexical: value.into(),
        ..Default::default()
    }
}
fn graph(records: Vec<CemValueRecord>) -> CemValueGraph {
    CemValueGraph {
        roots: vec![0],
        records,
    }
}

#[test]
fn empty_and_single_empty_string_are_distinct_native_roots() {
    let empty = encode(&[]);
    let one = encode(&[""]);
    assert_ne!(empty, one);
    assert_eq!(read(&empty), Vec::<String>::new());
    assert_eq!(read(&one), [""]);
    let g = CemValueGraph::decode(&empty, &limits()).unwrap();
    assert_eq!(g.roots, [0]);
    assert_eq!(g.records[0].kind, "reference");
    assert!(g.records[0].datatype.is_empty());
    assert!(g.records[0].targets.is_empty());
    assert_eq!(&empty[..5], b"CEMV\x03");
}

#[test]
fn exact_strings_and_duplicates_round_trip_without_projection() {
    let values = [
        "",
        "  ada\t",
        "a,b",
        "\"'&<tag>",
        "line\r\nnext",
        "👩🏽‍💻",
        "e\u{301}",
        "\0",
        "ada",
        "ada",
    ];
    assert_eq!(read(&encode(&values)), values);
}

#[test]
fn unpaired_utf16_refuses_instead_of_replacing() {
    for units in [&[0xd800][..], &[0xdc00], &[0xd800, 0x61], &[0x61, 0xdc00]] {
        assert!(encode_utf16(&[units], &limits(), &mut || Ok(()))
            .unwrap_err()
            .contains("UTF-16"));
    }
    assert_eq!(
        read(&encode_utf16(&[&[0xd83d, 0xde80]], &limits(), &mut || Ok(())).unwrap()),
        ["🚀"]
    );
}

#[test]
fn nested_references_and_output_occurrences_keep_order_and_sharing() {
    let g = graph(vec![
        reference(vec![1, 2, 1]),
        atom("a"),
        CemValueRecord {
            occurrence: true,
            ..reference(vec![3, 1])
        },
        atom("b"),
    ]);
    let bytes = g.encode(&limits()).unwrap();
    assert_eq!(read(&bytes), ["a", "b", "a", "a"]);
    let after = CemValueGraph::decode(&bytes, &limits()).unwrap();
    assert_eq!(after.records[0].targets, [1, 2, 1]);
}

#[test]
fn receiver_requires_reference_and_exact_authoritative_wrapper() {
    let mut g = graph(vec![
        CemValueRecord {
            kind: "attribute".into(),
            name: "selected-values".into(),
            native_content: true,
            values: vec![1],
            lexical: "not authoritative".into(),
            ..Default::default()
        },
        reference(vec![2]),
        atom("a,b"),
    ]);
    let bytes = g.encode(&limits()).unwrap();
    assert_eq!(
        decode_strings(
            &bytes,
            0,
            Some("selected-values"),
            &limits(),
            &mut || Ok(())
        )
        .unwrap(),
        ["a,b"]
    );
    for name in [None, Some("value"), Some("")] {
        assert!(decode_strings(&bytes, 0, name, &limits(), &mut || Ok(())).is_err());
    }
    assert!(decode_strings(
        &bytes,
        1,
        Some("selected-values"),
        &limits(),
        &mut || Ok(())
    )
    .is_err());
    g.records[0].namespace = "urn:other".into();
    assert!(decode_strings(
        &g.encode(&limits()).unwrap(),
        0,
        Some("selected-values"),
        &limits(),
        &mut || Ok(())
    )
    .is_err());
    g.records[0].namespace.clear();
    g.records[0].values = vec![];
    assert!(decode_strings(
        &g.encode(&limits()).unwrap(),
        0,
        Some("selected-values"),
        &limits(),
        &mut || Ok(())
    )
    .is_err());
    g.records[0].native_content = false;
    assert!(decode_strings(
        &g.encode(&limits()).unwrap(),
        0,
        Some("selected-values"),
        &limits(),
        &mut || Ok(())
    )
    .is_err());
    assert!(decode_strings(
        &graph(vec![atom("ada")]).encode(&limits()).unwrap(),
        0,
        None,
        &limits(),
        &mut || Ok(())
    )
    .is_err());
}

#[test]
fn receiver_rejects_non_string_members_and_partial_success() {
    for (kind, datatype, lexical) in [
        ("atomic", "null", ""),
        ("atomic", "integer", "1"),
        ("atomic", "boolean", "true"),
        ("atomic", "anyURI", "urn:a"),
        ("element", "string", ""),
        ("text", "string", "a"),
    ] {
        let g = graph(vec![
            reference(vec![1, 2]),
            atom("good"),
            CemValueRecord {
                kind: kind.into(),
                datatype: datatype.into(),
                lexical: lexical.into(),
                ..Default::default()
            },
        ]);
        assert!(
            decode_strings(
                &g.encode(&limits()).unwrap(),
                0,
                None,
                &limits(),
                &mut || Ok(())
            )
            .is_err(),
            "accepted {kind}/{datatype}"
        );
    }
}

#[test]
fn byte_count_depth_and_expanded_output_limits_are_enforced() {
    let bytes = encode(&["a", "b"]);
    for l in [
        CemValueArtifactLimits {
            max_bytes: bytes.len() - 1,
            ..limits()
        },
        CemValueArtifactLimits {
            max_values: 2,
            ..limits()
        },
    ] {
        assert!(decode_strings(&bytes, 0, None, &l, &mut || Ok(())).is_err());
    }
    let nested = graph(vec![reference(vec![1]), reference(vec![2]), atom("deep")])
        .encode(&limits())
        .unwrap();
    assert!(decode_strings(
        &nested,
        0,
        None,
        &CemValueArtifactLimits {
            max_depth: 1,
            ..limits()
        },
        &mut || Ok(())
    )
    .is_err());
    assert!(encode_utf16(
        &[&[], &[]],
        &CemValueArtifactLimits {
            max_values: 2,
            ..limits()
        },
        &mut || Ok(())
    )
    .is_err());
    assert!(encode_utf16(
        &[&[65; 200]],
        &CemValueArtifactLimits {
            max_bytes: 100,
            ..limits()
        },
        &mut || Ok(())
    )
    .is_err());
    let large = "x".repeat(1024);
    let g = graph(vec![reference(vec![1; 10]), atom(&large)]);
    let bytes = g.encode(&limits()).unwrap();
    assert!(decode_strings(
        &bytes,
        0,
        None,
        &CemValueArtifactLimits {
            max_bytes: bytes.len() + 100,
            ..limits()
        },
        &mut || Ok(())
    )
    .is_err());
}

#[test]
fn malformed_graphs_integrity_and_versions_refuse() {
    let bytes = encode(&["safe"]);
    for i in [0, 5, bytes.len() - 1] {
        let mut bad = bytes.clone();
        bad[i] ^= 1;
        assert!(decode_strings(&bad, 0, None, &limits(), &mut || Ok(())).is_err());
    }
    let mut future = bytes.clone();
    future[4] = 255;
    assert!(decode_strings(&future, 0, None, &limits(), &mut || Ok(())).is_err());
    assert!(decode_strings(
        &bytes[..bytes.len() - 1],
        0,
        None,
        &limits(),
        &mut || Ok(())
    )
    .is_err());
    for g in [
        graph(vec![reference(vec![99])]),
        graph(vec![reference(vec![0])]),
    ] {
        // Forge a checksummed envelope so graph admission, not integrity alone, rejects it.
        let body = rmp_serde::to_vec_named(&g).unwrap();
        let mut raw = b"CEMV\x03".to_vec();
        raw.extend(blake3::hash(&body).as_bytes());
        raw.extend(body);
        assert!(decode_strings(&raw, 0, None, &limits(), &mut || Ok(())).is_err());
    }
}

#[test]
fn cancellation_returns_no_partial_output_and_retry_is_independent() {
    let bytes = encode(&["a", "b"]);
    for stop in [1, 3, 8] {
        let mut calls = 0;
        assert!(decode_strings(&bytes, 0, None, &limits(), &mut || {
            calls += 1;
            if calls >= stop {
                Err("canceled".into())
            } else {
                Ok(())
            }
        })
        .is_err());
    }
    assert!(encode_utf16(&[&[65; 2048]], &limits(), &mut || Err("canceled".into())).is_err());
    assert_eq!(read(&bytes), ["a", "b"]);
}
