//! The approved forced-color reset is a typed, local permission, not a general
//! importance override. No media-query equivalence or raw CSS parsing occurs here.
use crate::{
    css_resources::{attribute, named},
    parser::{tree::RetainedCemTree, AstNodeId},
};

#[inline(never)]
fn components(tree: &RetainedCemTree, id: AstNodeId) -> Option<Vec<AstNodeId>> {
    let mut result = Vec::new();
    for &child in &tree.node(id)?.children {
        if !named(tree, child, "component-value") {
            return None;
        }
        if !matches!(
            attribute(tree, child, "kind"),
            Some("whitespace" | "comment")
        ) {
            result.push(child);
        }
    }
    Some(result)
}

#[inline(never)]
fn keyword(tree: &RetainedCemTree, id: AstNodeId, value: &str) -> bool {
    named(tree, id, "component-value")
        && attribute(tree, id, "kind") == Some("ident")
        && attribute(tree, id, "value").is_some_and(|v| v.eq_ignore_ascii_case(value))
        && tree.node(id).is_some_and(|n| n.children.is_empty())
}

/// Recognize exactly one parenthesized forced-colors:active feature, using the
/// importer's decoded identifiers and typed punctuation. Import conditions do
/// not enter this path; neither do OR lists, negation or inferred equivalents.
pub(super) fn is_active_guard(tree: &RetainedCemTree, rule: AstNodeId) -> bool {
    (|| {
        if !named(tree, rule, "rule")
            || attribute(tree, rule, "kind") != Some("at")
            || !attribute(tree, rule, "name").is_some_and(|n| n.eq_ignore_ascii_case("media"))
        {
            return None;
        }
        let [container] = tree.node(rule)?.children.as_slice() else {
            return None;
        };
        if !named(tree, *container, "at-rule") {
            return None;
        }
        let groups: Vec<_> = tree
            .node(*container)?
            .children
            .iter()
            .copied()
            .filter(|id| named(tree, *id, "group-media"))
            .collect();
        let [group] = groups.as_slice() else {
            return None;
        };
        let [query] = tree.node(*group)?.children.as_slice() else {
            return None;
        };
        if !named(tree, *query, "media-query")
            || attribute(tree, *query, "syntax-valid") != Some("true")
        {
            return None;
        }
        let values = components(tree, *query)?;
        let [paren] = values.as_slice() else {
            return None;
        };
        if attribute(tree, *paren, "kind") != Some("paren") {
            return None;
        }
        let [block] = tree.node(*paren)?.children.as_slice() else {
            return None;
        };
        if !named(tree, *block, "block") || attribute(tree, *block, "kind") != Some("paren") {
            return None;
        }
        let feature = components(tree, *block)?;
        let [name, colon, value] = feature.as_slice() else {
            return None;
        };
        (keyword(tree, *name, "forced-colors")
            && attribute(tree, *colon, "kind") == Some("delimiter")
            && attribute(tree, *colon, "token") == Some(":")
            && tree.node(*colon)?.children.is_empty()
            && keyword(tree, *value, "active"))
        .then_some(())
    })()
    .is_some()
}

/// All direct important declarations must be the complete unique reset bundle.
/// Normal declarations and nested rules keep their existing independent policy.
pub(super) fn has_reset_bundle(tree: &RetainedCemTree, container: AstNodeId) -> bool {
    (|| {
        let mut seen = 0;
        for &id in &tree.node(container)?.children {
            if !named(tree, id, "declaration") {
                continue;
            }
            match attribute(tree, id, "important") {
                None | Some("false") => continue,
                Some("true") => {}
                _ => return None,
            }
            let name = attribute(tree, id, "name")?;
            let (bit, value) = if name.eq_ignore_ascii_case("color") {
                (1, "inherit")
            } else if name.eq_ignore_ascii_case("background-color") {
                (2, "transparent")
            } else if name.eq_ignore_ascii_case("background-image") {
                (4, "none")
            } else {
                return None;
            };
            if seen & bit != 0 {
                return None;
            }
            let values = components(tree, id)?;
            let [token] = values.as_slice() else {
                return None;
            };
            if !keyword(tree, *token, value) {
                return None;
            }
            seen |= bit;
        }
        (seen == 7).then_some(())
    })()
    .is_some()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::import::import_data;

    #[test]
    fn malformed_or_raw_metadata_cannot_grant_forced_reset_permission() {
        for body in [
            "<rule kind='at' name='media' prelude='(forced-colors:active)'/>",
            "<rule kind='at' name='media'><at-rule name='media'><group-media><media-query syntax-valid='true' value='(forced-colors:active)'/></group-media></at-rule></rule>",
            "<rule kind='at' name='media'><at-rule name='media'><group-media><media-query syntax-valid='false'><component-value kind='paren' token='(forced-colors:active)'/></media-query></group-media></at-rule></rule>",
        ] {
            let tree=import_data(&format!("<stylesheet xmlns='https://cem.dev/ns/data/css/1'>{body}</stylesheet>"),"application/xml","cem","urn:malformed").unwrap();
            let rule=tree.node(tree.node(0).unwrap().children[0]).unwrap().children[0];
            assert!(!is_active_guard(&tree,rule));
        }
        for value in [
            "",
            "<component-value kind='unknown' value='inherit' token='inherit'/>",
        ] {
            let tree=import_data(&format!("<rule xmlns='https://cem.dev/ns/data/css/1' kind='style'><declaration name='color' value='inherit' important='true'>{value}</declaration><declaration name='background-color' value='transparent' important='true'/><declaration name='background-image' value='none' important='true'/></rule>"),"application/xml","cem","urn:malformed").unwrap();
            assert!(!has_reset_bundle(&tree, tree.node(0).unwrap().children[0]));
        }
    }
}
