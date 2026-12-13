use cem_ml::value::{
    artifact::CemValueArtifactLimits,
    string_sequence::{decode_strings, encode_utf16_segments},
};

#[test]
fn flat_utf16_preserves_member_boundaries_and_unicode() {
    for values in [
        vec![],
        vec![""],
        vec!["", " a,b ", "\"<&", "line\r\nnext", "👩🏽‍💻", "same", "same"],
    ] {
        let members: Vec<Vec<u16>> = values.iter().map(|s| s.encode_utf16().collect()).collect();
        let units: Vec<_> = members.iter().flatten().copied().collect();
        let lengths: Vec<_> = members.iter().map(|s| s.len() as u32).collect();
        let bytes =
            encode_utf16_segments(&units, &lengths, &Default::default(), &mut || Ok(())).unwrap();
        assert_eq!(
            decode_strings(&bytes, 0, None, &Default::default(), &mut || Ok(())).unwrap(),
            values
        );
    }
}
#[test]
fn malformed_segments_surrogates_and_limits_refuse_atomically() {
    for (units, lengths) in [
        (vec![65], vec![]),
        (vec![65], vec![0]),
        (vec![], vec![1]),
        (vec![65], vec![u32::MAX, 1]),
        (vec![0xd800], vec![1]),
        (vec![0xd83d, 0xde80], vec![1, 1]),
    ] {
        assert!(
            encode_utf16_segments(&units, &lengths, &Default::default(), &mut || Ok(())).is_err()
        );
    }
    assert!(encode_utf16_segments(
        &[],
        &[0, 0],
        &CemValueArtifactLimits {
            max_values: 2,
            ..Default::default()
        },
        &mut || Ok(())
    )
    .is_err());
    assert!(encode_utf16_segments(
        &[65; 100],
        &[100],
        &CemValueArtifactLimits {
            max_bytes: 100,
            ..Default::default()
        },
        &mut || Ok(())
    )
    .is_err());
    assert!(
        encode_utf16_segments(&[65], &[1], &Default::default(), &mut || Err(
            "canceled".into()
        ))
        .is_err()
    );
}
