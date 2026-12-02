//! Browser publication fence for retained SSR markup in virtual applications.
use crate::ssr_preparation::{check, problem};
use cem_ml::{
    diagnostics::Diagnostic,
    operation_control::OperationControl,
    parser::{
        tree::{CemTreeNodeKind, RetainedCemTree},
        AstNodeId,
    },
    schema::registry::{HTML_NAMESPACE_URI, SVG_NAMESPACE_URI},
    ssr_artifact::CemSsrPageArtifact,
};

fn is_application(tree: &RetainedCemTree, id: AstNodeId) -> bool {
    tree.node(id)
        .and_then(|node| node.name.as_ref())
        .is_some_and(|name| {
            name.namespace_uri == HTML_NAMESPACE_URI && name.local_name == "cem-application"
        })
}

pub(crate) fn within_application(tree: &RetainedCemTree, mut id: AstNodeId) -> bool {
    loop {
        if is_application(tree, id) {
            return true;
        }
        match tree.node(id).and_then(|node| node.parent) {
            Some(parent) => id = parent,
            None => return false,
        }
    }
}

pub(crate) fn validate(
    page: &CemSsrPageArtifact,
    tree: &RetainedCemTree,
    root: AstNodeId,
    protected: bool,
    control: &OperationControl,
) -> Result<(), Vec<Diagnostic>> {
    let mut pending = vec![(root, protected)];
    while let Some((id, protected)) = pending.pop() {
        check(page, control)?;
        let node = tree.node(id).expect("retained SSR node");
        let protected = protected || is_application(tree, id);
        if node.kind == CemTreeNodeKind::Element {
            let name = node.name.as_ref().expect("named SSR element");
            if protected && !element_is_network_free(tree, id) {
                return Err(problem(
                    page,
                    Some(tree),
                    Some(id),
                    "cem.ssr.application_network_publication",
                    "Unmanaged browser network load in server-rendered application output",
                ));
            }
            if name.namespace_uri == HTML_NAMESPACE_URI
                && name.local_name.eq_ignore_ascii_case("template")
                && !node.attributes.iter().any(|&attribute| {
                    tree.node(attribute)
                        .and_then(|attribute| attribute.name.as_ref())
                        .is_some_and(|name| {
                            matches!(
                                name.local_name.as_str(),
                                "shadowroot" | "shadowrootmode" | "for"
                            )
                        })
                })
            {
                continue;
            }
        }
        pending.extend(node.children.iter().rev().map(|&child| (child, protected)));
    }
    Ok(())
}

fn element_is_network_free(tree: &RetainedCemTree, id: AstNodeId) -> bool {
    let node = tree.node(id).expect("retained SSR element");
    let name = node.name.as_ref().expect("named SSR element");
    let svg = name.namespace_uri == SVG_NAMESPACE_URI;
    let tag = name.local_name.to_ascii_lowercase();
    if (!svg && name.namespace_uri != HTML_NAMESPACE_URI)
        || matches!(
            tag.as_str(),
            "script"
                | "base"
                | "meta"
                | "link"
                | "iframe"
                | "frame"
                | "frameset"
                | "object"
                | "embed"
                | "portal"
                | "fencedframe"
                | "applet"
                | "animate"
                | "animatetransform"
                | "animatemotion"
                | "set"
                | "discard"
                | "foreignobject"
                | "noscript"
                | "plaintext"
                | "xmp"
                | "noembed"
                | "noframes"
        )
    {
        return false;
    }
    let mut dialog_form = false;
    for &attribute in &node.attributes {
        let attribute = tree.node(attribute).expect("retained SSR attribute");
        let name = attribute.name.as_ref().expect("named SSR attribute");
        let local = name.local_name.to_ascii_lowercase();
        let value = &attribute.value;
        if local.starts_with("on")
            || matches!(
                local.as_str(),
                "is" | "srcdoc"
                    | "srcset"
                    | "imagesrcset"
                    | "imagesizes"
                    | "action"
                    | "formaction"
                    | "ping"
                    | "archive"
                    | "code"
                    | "codebase"
                    | "classid"
                    | "background"
                    | "poster"
                    | "longdesc"
                    | "manifest"
                    | "profile"
                    | "lowsrc"
                    | "dynsrc"
                    | "usemap"
                    | "target"
                    | "formtarget"
                    | "formmethod"
                    | "form"
                    | "download"
                    | "attributionsrc"
                    | "shadowroot"
                    | "shadowrootmode"
            )
            || (tag == "template" && local == "for")
            || (local == "src"
                && !matches!(
                    tag.as_str(),
                    "cem-element" | "cem-demo-element" | "http-request" | "location-element"
                ))
            || (local == "href" && (svg || !tag.contains('-')))
            || ((local == "style" || svg) && !css_is_network_free(value))
        {
            return false;
        }
        if tag == "form" && local == "method" && name.namespace_uri.is_empty() {
            dialog_form = value.eq_ignore_ascii_case("dialog");
        }
    }
    if tag == "style" {
        let mut css = String::new();
        for &child in &node.children {
            let child = tree.node(child).expect("retained stylesheet text");
            if child.kind != CemTreeNodeKind::Text {
                return false;
            }
            css.push_str(&child.value);
        }
        return !css.contains('<') && css_is_network_free(&css);
    }
    tag != "form" || dialog_form
}

fn css_is_network_free(css: &str) -> bool {
    let css = css.to_ascii_lowercase();
    // Scan the raw spelling. Comment delimiters in quoted strings must not
    // conceal a resource-bearing token later in the stylesheet.
    !css.contains('\\')
        && !css.contains("@import")
        && !["url", "src", "image", "image-set"]
            .into_iter()
            .any(|function| {
                css.match_indices(function)
                    .any(|(offset, _)| css[offset + function.len()..].trim_start().starts_with('('))
            })
}
