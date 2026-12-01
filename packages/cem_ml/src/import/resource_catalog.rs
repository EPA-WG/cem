//! Versioned message vocabulary over the shared retained import tree.
use super::{import_bytes_with_lexical_scopes, import_data_bytes, DATA_NS};
use crate::{
    parser::{
        tree::{CemTreeNode, CemTreeNodeKind as Kind, RetainedCemTree},
        AstNodeId,
    },
    schema::{ir::OpenContentAction, vocab::CompiledSchema},
    source_map::FrameSpan,
};
use serde::Serialize;
use std::{collections::BTreeMap, sync::Arc};

type Fields<'a> = BTreeMap<&'a str, &'a str>;
type CatalogError = &'static str;
const INVALID: CatalogError = "cem.locale.invalid-catalog";
const ROW_FIELDS: &[&str] = &["key", "text", "args", "kind", "selector", "case"];

#[derive(Clone, PartialEq, Eq, Serialize)]
pub struct MessageSignature {
    args: BTreeMap<String, String>,
    kind: String,
    selector: Option<String>,
}

struct Message {
    signature: MessageSignature,
    variants: BTreeMap<String, (AstNodeId, String)>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MessageProjection<'a> {
    pub signature: &'a MessageSignature,
    pub text: &'a str,
    pub source_uri: &'a str,
    pub source_key: Option<String>,
    pub line: Option<u32>,
}

pub struct ResourceCatalog {
    owner: Arc<RetainedCemTree>,
    messages: BTreeMap<String, Message>,
}

impl ResourceCatalog {
    /// Map admitted source bytes to v1 messages while retaining the original
    /// document. CSV version and language are supplied by its manifest entry.
    pub fn import(
        bytes: &[u8],
        mime: &str,
        uri: &str,
        lang: &str,
        csv: &BTreeMap<String, String>,
    ) -> Result<Self, CatalogError> {
        if bytes.len() > 256 * 1024 {
            return Err("cem.locale.catalog-limit");
        }
        let owner = match mime {
            "text/cem-ml" if csv.is_empty() => {
                let mut schema = CompiledSchema::cem_core();
                // This document uses the catalog vocabulary below instead of HTML elements.
                schema.open_content.defaults.html_unknown_element = OpenContentAction::Accept;
                let source = import_bytes_with_lexical_scopes(bytes, mime, uri, schema)
                    .map_err(|_| INVALID)?;
                if source
                    .captured
                    .diagnostics()
                    .iter()
                    .any(|diagnostic| diagnostic.severity.is_hard_violation())
                {
                    return Err(INVALID);
                }
                source.tree
            }
            "application/json" | "application/yaml" if csv.is_empty() => {
                import_data_bytes(bytes, mime, "cem", uri).map_err(|_| INVALID)?
            }
            "text/csv" => import_data_bytes(bytes, "text/csv;header=present", "cem", uri)
                .map_err(|_| INVALID)?,
            _ => return Err(INVALID),
        };
        let roots = children(&owner, node(&owner, 0)?)?;
        let roots = match roots.as_slice() {
            [header, rest @ ..]
                if mime == "text/cem-ml" && named(&owner, *header, "", "@doc").is_ok() =>
            {
                rest
            }
            roots => roots,
        };
        let [root] = roots else {
            return Err(INVALID);
        };
        let root = *root;
        let mut messages = BTreeMap::new();
        match mime {
            "text/cem-ml" => {
                let parent = named(&owner, root, "", "resources")?;
                let fields = attributes(&owner, parent)?;
                header(&fields, lang)?;
                for child in children(&owner, parent)? {
                    let message = named(&owner, child, "", "message")?;
                    let mut row = attributes(&owner, message)?;
                    let body = text(&owner, message)?;
                    if row.contains_key("text") && !body.is_empty() {
                        return Err(INVALID);
                    }
                    row.entry("text").or_insert(&body);
                    add_message(&mut messages, child, &row)?;
                }
            }
            "text/csv" => {
                if !csv.contains_key("key")
                    || !csv.contains_key("text")
                    || csv
                        .keys()
                        .any(|field| !ROW_FIELDS.contains(&field.as_str()))
                    || csv.values().any(String::is_empty)
                    || csv
                        .values()
                        .collect::<std::collections::BTreeSet<_>>()
                        .len()
                        != csv.len()
                {
                    return Err(INVALID);
                }
                for child in &named(&owner, root, DATA_NS, "array")?.children {
                    let cells = properties(&owner, *child)?;
                    let mut row = Fields::new();
                    for (field, column) in csv {
                        let cell = cells.get(column.as_str()).ok_or(INVALID)?;
                        let value = data_scalar(&owner, *cell, "string")?;
                        if !value.is_empty() || field == "key" || field == "text" {
                            row.insert(field.as_str(), value);
                        }
                    }
                    add_message(&mut messages, *child, &row)?;
                }
            }
            _ => {
                let mut properties = properties(&owner, root)?;
                let rows = properties.remove("messages").ok_or(INVALID)?;
                let mut fields = Fields::new();
                for (key, id) in properties {
                    let value = data_scalar(
                        &owner,
                        id,
                        if key == "version" { "number" } else { "string" },
                    )?;
                    fields.insert(key, value);
                }
                header(&fields, lang)?;
                for child in &named(&owner, rows, DATA_NS, "array")?.children {
                    let row = properties_to_strings(&owner, *child)?;
                    add_message(&mut messages, *child, &row)?;
                }
            }
        }
        if messages
            .values()
            .any(|message| !message.variants.contains_key("other"))
        {
            return Err(INVALID);
        }
        Ok(Self { owner, messages })
    }

    pub fn validate_translation(&self, default: &Self) -> Result<(), CatalogError> {
        for (key, message) in &self.messages {
            if !default
                .messages
                .get(key)
                .is_some_and(|base| base.signature == message.signature)
            {
                return Err("cem.locale.incompatible-translation");
            }
        }
        Ok(())
    }

    pub fn message(&self, key: &str, branch: &str) -> Option<MessageProjection<'_>> {
        let message = self.messages.get(key)?;
        let (node, text) = message
            .variants
            .get(branch)
            .or_else(|| message.variants.get("other"))?;
        Some(MessageProjection {
            signature: &message.signature,
            text,
            source_uri: self.owner.source_uri(),
            source_key: self.owner.source_key(*node),
            line: self
                .owner
                .source_node_map(*node)
                .and_then(|source| {
                    let offset = match &source.current()?.span {
                        FrameSpan::Single(range) => range.start,
                        FrameSpan::Multi(ranges) => ranges.first()?.start,
                    };
                    self.owner
                        .source_byte_coordinate(offset)
                        .map(|position| position.line)
                })
                .or_else(|| self.owner.source_line_number(*node)),
        })
    }
}

fn header(fields: &Fields<'_>, lang: &str) -> Result<(), CatalogError> {
    if fields.len() != 2
        || fields.get("version") != Some(&"1")
        || !fields
            .get("lang")
            .is_some_and(|value| value.eq_ignore_ascii_case(lang))
    {
        return Err(INVALID);
    }
    Ok(())
}

fn node(tree: &RetainedCemTree, id: AstNodeId) -> Result<&CemTreeNode, CatalogError> {
    tree.node(id).ok_or(INVALID)
}
fn named<'a>(
    tree: &'a RetainedCemTree,
    id: AstNodeId,
    namespace: &str,
    local: &str,
) -> Result<&'a CemTreeNode, CatalogError> {
    let node = node(tree, id)?;
    if node
        .name
        .as_ref()
        .is_some_and(|name| name.namespace_uri == namespace && name.local_name == local)
    {
        Ok(node)
    } else {
        Err(INVALID)
    }
}
fn children(tree: &RetainedCemTree, parent: &CemTreeNode) -> Result<Vec<AstNodeId>, CatalogError> {
    let mut children = Vec::new();
    for id in &parent.children {
        let child = node(tree, *id)?;
        match child.kind {
            Kind::Element => children.push(*id),
            Kind::Comment => {}
            Kind::Text if child.value.trim().is_empty() => {}
            _ => return Err(INVALID),
        }
    }
    Ok(children)
}
fn attributes<'a>(
    tree: &'a RetainedCemTree,
    parent: &CemTreeNode,
) -> Result<Fields<'a>, CatalogError> {
    let mut fields = Fields::new();
    for id in &parent.attributes {
        let attr = node(tree, *id)?;
        let name = attr.name.as_ref().ok_or(INVALID)?;
        // A literal attribute may have one text value node. References stay inert.
        if !name.namespace_uri.is_empty()
            || tree
                .attribute_value_nodes(*id)
                .unwrap_or(&[])
                .iter()
                .any(|value| {
                    !matches!(
                        tree.ast().get(*value),
                        Some(crate::parser::CemAstNode::Text { .. })
                    )
                })
            || fields
                .insert(name.local_name.as_str(), attr.value.as_str())
                .is_some()
        {
            return Err(INVALID);
        }
    }
    Ok(fields)
}
fn text(tree: &RetainedCemTree, parent: &CemTreeNode) -> Result<String, CatalogError> {
    let mut value = String::new();
    for id in &parent.children {
        let child = node(tree, *id)?;
        if child.kind != Kind::Text {
            return Err(INVALID);
        }
        value.push_str(&child.value);
    }
    Ok(value)
}
fn properties(
    tree: &RetainedCemTree,
    id: AstNodeId,
) -> Result<BTreeMap<&str, AstNodeId>, CatalogError> {
    let mut fields = BTreeMap::new();
    for child in &named(tree, id, DATA_NS, "object")?.children {
        let property = named(tree, *child, DATA_NS, "property")?;
        let &[value] = property.children.as_slice() else {
            return Err(INVALID);
        };
        let fields_of_property = attributes(tree, property)?;
        let key = fields_of_property.get("name").ok_or(INVALID)?;
        if fields.insert(*key, value).is_some() {
            return Err(INVALID);
        }
    }
    Ok(fields)
}
fn data_scalar<'a>(
    tree: &'a RetainedCemTree,
    id: AstNodeId,
    kind: &str,
) -> Result<&'a str, CatalogError> {
    let value = named(tree, id, DATA_NS, kind)?;
    match value.children.as_slice() {
        [] => Ok(""),
        [id] => {
            let child = node(tree, *id)?;
            if child.kind == Kind::Text {
                Ok(&child.value)
            } else {
                Err(INVALID)
            }
        }
        _ => Err(INVALID),
    }
}
fn properties_to_strings(
    tree: &RetainedCemTree,
    root: AstNodeId,
) -> Result<Fields<'_>, CatalogError> {
    properties(tree, root)?
        .into_iter()
        .map(|(key, id)| Ok((key, data_scalar(tree, id, "string")?)))
        .collect()
}
fn identifier(value: &str) -> bool {
    value.len() <= 128
        && value
            .as_bytes()
            .first()
            .is_some_and(u8::is_ascii_alphabetic)
        && value
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'.' | b'-' | b'_'))
}
fn add_message(
    messages: &mut BTreeMap<String, Message>,
    node: AstNodeId,
    row: &Fields<'_>,
) -> Result<(), CatalogError> {
    if row.keys().any(|field| !ROW_FIELDS.contains(field)) {
        return Err(INVALID);
    }
    let key = *row
        .get("key")
        .filter(|key| identifier(key))
        .ok_or(INVALID)?;
    let text = *row.get("text").ok_or(INVALID)?;
    let mut args = BTreeMap::new();
    for arg in row
        .get("args")
        .filter(|args| !args.is_empty())
        .into_iter()
        .flat_map(|args| args.split_whitespace())
    {
        let (name, kind) = arg.split_once(':').ok_or(INVALID)?;
        if !identifier(name)
            || !matches!(kind, "string" | "number")
            || args.insert(name.to_owned(), kind.to_owned()).is_some()
        {
            return Err(INVALID);
        }
    }
    let kind = row.get("kind").copied().unwrap_or("text");
    let branch = row.get("case").copied().unwrap_or("other");
    let selector = row.get("selector").copied();
    let selector_type = selector.and_then(|name| args.get(name)).map(String::as_str);
    match kind {
        "text" if selector.is_none() && branch == "other" => {}
        "cardinal" | "ordinal"
            if selector_type == Some("number")
                && matches!(branch, "zero" | "one" | "two" | "few" | "many" | "other") => {}
        "select" if selector_type == Some("string") && identifier(branch) => {}
        _ => return Err(INVALID),
    }
    let mut rest = text;
    while let Some((before, after)) = rest.split_once("[[") {
        let (name, next) = after.split_once("]]").ok_or(INVALID)?;
        if before.contains("]]") || !args.contains_key(name) {
            return Err(INVALID);
        }
        rest = next;
    }
    if rest.contains("]]") {
        return Err(INVALID);
    }
    let signature = MessageSignature {
        args,
        kind: kind.into(),
        selector: selector.map(String::from),
    };
    let message = messages.entry(key.into()).or_insert_with(|| Message {
        signature: signature.clone(),
        variants: BTreeMap::new(),
    });
    if message.signature != signature
        || message
            .variants
            .insert(branch.into(), (node, text.into()))
            .is_some()
    {
        return Err(INVALID);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn native_cem_message_branches_keep_the_source_and_plain_text() {
        let catalog = ResourceCatalog::import(
            br#"@doc cem-ml 1
{resources @version=1 @lang=en |
  {message @key=files.open @kind=cardinal @selector=count @args="count:number" @case=one | Open [[count]] file}
  {message @key=files.open @kind=cardinal @selector=count @args="count:number" @case=other | Open [[count]] files}
  {message @key=optional}
}"#,
            "text/cem-ml",
            "memory:messages",
            "en",
            &BTreeMap::new(),
        ).unwrap();
        let message = catalog.message("files.open", "one").unwrap();
        assert_eq!(message.text, "Open [[count]] file");
        assert_eq!(message.source_uri, "memory:messages");
        assert!(message.source_key.is_some());
        assert_eq!(message.line, Some(3));
        assert_eq!(
            catalog.message("files.open", "many").unwrap().text,
            "Open [[count]] files"
        );
        assert_eq!(catalog.message("optional", "other").unwrap().text, "");
        assert!(catalog.message("missing", "other").is_none());
    }

    #[test]
    fn executable_cem_nodes_do_not_become_message_data() {
        for text in [
            "{message @key=sample | {a | markup}}",
            "{message @key=sample | {$secret}}",
            "{message @key=sample @text={$secret}}",
            "{message @key=sample | [[unknown]]}",
        ] {
            let source = format!("@doc cem-ml 1\n{{resources @version=1 @lang=en | {text}}}");
            assert_eq!(
                ResourceCatalog::import(
                    source.as_bytes(),
                    "text/cem-ml",
                    "memory:test",
                    "en",
                    &BTreeMap::new()
                )
                .err(),
                Some(INVALID),
                "{text}"
            );
        }
    }
}
