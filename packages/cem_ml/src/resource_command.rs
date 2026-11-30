//! Native resource-backed commands. The host supplies the admitted logical route, ordered
//! from content to app. An invocation ID identifies work only inside its issuing coordinator.
use crate::parser::{document::CemDocument, tree::RetainedCemTree, AstNodeId, CemAstNode};
use serde_json::Value;
use std::{
    collections::{BTreeMap, BTreeSet},
    sync::{
        atomic::{AtomicU64, Ordering},
        Arc,
    },
};

pub type Parameters = BTreeMap<String, ParameterValue>;
pub enum ParameterValue {
    Scalar(Value),
    Native(Arc<RetainedCemTree>),
}

#[derive(Debug, PartialEq, Eq)]
struct Field {
    kind: String,
    required: bool,
    repeated: bool,
    private: bool,
    choices: BTreeSet<String>,
    min_length: usize,
}
#[derive(Debug, PartialEq, Eq)]
struct Definition {
    revision: u64,
    single_recipient: bool,
    fields: BTreeMap<String, Field>,
}

fn literal_attribute<'a>(
    doc: &'a CemDocument,
    node: &CemAstNode,
    name: &str,
) -> Option<Option<&'a str>> {
    let CemAstNode::Element { attributes, .. } = node else {
        return None;
    };
    attributes.iter().find_map(|id| match doc.get(*id)? {
        CemAstNode::Attribute {
            expanded_name,
            value,
            ..
        } if expanded_name.local_name == name && expanded_name.namespace_uri.is_empty() => {
            Some(value.as_deref())
        }
        _ => None,
    })
}

fn attr<'a>(doc: &'a CemDocument, node: &CemAstNode, name: &str) -> Option<&'a str> {
    literal_attribute(doc, node, name).flatten()
}

fn children<'a>(
    doc: &'a CemDocument,
    parent: &'a CemAstNode,
    name: &'a str,
) -> impl Iterator<Item = &'a CemAstNode> {
    let ids = match parent {
        CemAstNode::Element { children, .. } => children.as_slice(),
        _ => &[],
    };
    ids.iter()
        .filter_map(|id| doc.get(*id))
        .filter(move |node| element_named(node, name))
}

fn element_named(node: &CemAstNode, name: &str) -> bool {
    matches!(node, CemAstNode::Element { expanded_name, .. }
        if expanded_name.local_name == name && expanded_name.namespace_uri.is_empty())
}

fn attribute_flag(doc: &CemDocument, node: &CemAstNode, name: &str) -> Result<bool, &'static str> {
    match attr(doc, node, name) {
        Some("true") => Ok(true),
        None | Some("false") => Ok(false),
        _ => Err("invalid boolean"),
    }
}

#[derive(Default, Debug)]
pub struct CommandCatalog(BTreeMap<String, Arc<Definition>>);

impl CommandCatalog {
    pub fn from_manifest(doc: &CemDocument, manifest: AstNodeId) -> Result<Self, &'static str> {
        let manifest = doc.get(manifest).ok_or("missing manifest")?;
        if !element_named(manifest, "manifest") || attr(doc, manifest, "version") != Some("1") {
            return Err("unsupported manifest");
        }
        let mut commands = BTreeMap::new();
        for command in children(doc, manifest, "command") {
            let id = attr(doc, command, "id")
                .filter(|x| !x.is_empty())
                .ok_or("missing command ID")?;
            let revision = attr(doc, command, "revision")
                .and_then(|v| v.parse::<u64>().ok())
                .filter(|v| *v > 0)
                .ok_or("invalid revision")?;
            let single_recipient = match literal_attribute(doc, command, "recipient-policy") {
                Some(Some("single")) => true,
                Some(Some("all-eligible")) if id != "file.save-as" => false,
                None => id == "file.save-as",
                _ => return Err("invalid recipient policy"),
            };
            let mut schemas = children(doc, command, "parameters");
            let mut fields = BTreeMap::new();
            if let Some(schema) = schemas.next() {
                if schemas.next().is_some() {
                    return Err("duplicate parameter schema");
                }
                for param in children(doc, schema, "parameter") {
                    let name = attr(doc, param, "name")
                        .filter(|x| !x.is_empty())
                        .ok_or("missing parameter name")?;
                    let kind = attr(doc, param, "type").ok_or("missing parameter type")?;
                    if !matches!(
                        kind,
                        "string" | "enum" | "boolean" | "number" | "null" | "native"
                    ) {
                        return Err("unsupported parameter type");
                    }
                    let mut choices = BTreeSet::new();
                    for choice in children(doc, param, "choice") {
                        if !choices.insert(
                            attr(doc, choice, "value")
                                .ok_or("missing enum value")?
                                .to_owned(),
                        ) {
                            return Err("duplicate choice");
                        }
                    }
                    if (kind == "enum") == choices.is_empty() {
                        return Err("invalid choices");
                    }
                    let repeated = attribute_flag(doc, param, "repeated")?;
                    if kind == "native" && repeated {
                        return Err("unsupported native cardinality");
                    }
                    let field = Field {
                        kind: kind.into(),
                        required: attribute_flag(doc, param, "required")?,
                        repeated,
                        private: kind == "native"
                            || attribute_flag(doc, param, "sensitive")?
                            || attr(doc, param, "delivery") == Some("endpoint-only"),
                        choices,
                        min_length: attr(doc, param, "min-length")
                            .unwrap_or("0")
                            .parse()
                            .map_err(|_| "invalid minimum length")?,
                    };
                    if fields.insert(name.into(), field).is_some() {
                        return Err("duplicate parameter");
                    }
                }
            }
            if commands
                .insert(
                    id.into(),
                    Arc::new(Definition {
                        revision,
                        single_recipient,
                        fields,
                    }),
                )
                .is_some()
            {
                return Err("duplicate command");
            }
        }
        Ok(Self(commands))
    }
}

impl Field {
    fn accepts(&self, value: &ParameterValue) -> bool {
        let ParameterValue::Scalar(value) = value else {
            return self.kind == "native";
        };
        let accepts_one = |v: &Value| match self.kind.as_str() {
            "string" => v
                .as_str()
                .is_some_and(|s| s.chars().count() >= self.min_length),
            "enum" => v.as_str().is_some_and(|s| self.choices.contains(s)),
            "number" => v.is_number(),
            "boolean" => v.is_boolean(),
            "null" => v.is_null(),
            _ => false,
        };
        if self.repeated {
            value.as_array().is_some_and(|v| v.iter().all(accepts_one))
        } else {
            accepts_one(value)
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub struct InvocationId(u64);

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Succeeded,
    Cancelled,
    Unavailable,
    Unhandled,
    Failed,
}
#[derive(Debug, PartialEq, Eq)]
pub struct CommandResult {
    pub invocation: InvocationId,
    pub status: Status,
    pub code: Option<&'static str>,
}

enum SelectionError {
    Unavailable,
    DuplicateHandler,
}

/// The host increments the epoch on revocation and changes registration on replacement.
/// Each entry describes this particular command at one owner, even when only a guard exists.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Owner {
    pub identity: u64,
    pub registration: u64,
    pub eligible: Option<bool>,
    pub guarded: bool,
}
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Route {
    pub instance: u64,
    pub generation: u64,
    pub epoch: u64,
    pub context: u64,
    pub document_revision: u64,
    pub owners: Vec<Owner>,
}
impl Route {
    fn provider(&self) -> Result<&Owner, Status> {
        let mut seen = BTreeSet::new();
        if self.owners.iter().any(|owner| !seen.insert(owner.identity)) {
            return Err(Status::Unavailable);
        }
        let nearest = self
            .owners
            .iter()
            .find(|owner| owner.eligible.is_some())
            .ok_or(Status::Unhandled)?;
        if nearest.eligible == Some(true) {
            Ok(nearest)
        } else {
            Err(Status::Unavailable)
        }
    }
}
/// A registration is local to one admitted owner and registration revision.
#[derive(Clone, Debug)]
pub struct Handler {
    pub node: AstNodeId,
    pub procedure: String,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub struct DeliveryId {
    invocation: InvocationId,
    handler: AstNodeId,
}

impl DeliveryId {
    pub fn invocation(self) -> InvocationId {
        self.invocation
    }
}

struct Running {
    remaining: BTreeSet<AstNodeId>,
    failed: bool,
    command: String,
    instance: u64,
    context: u64,
}

struct Pending {
    handlers: Option<Vec<Handler>>,
    command: String,
    definition: Arc<Definition>,
    route: Route,
}

pub struct CommandCoordinator {
    catalog: CommandCatalog,
    pending: BTreeMap<InvocationId, Pending>,
    running: BTreeMap<InvocationId, Running>,
}

impl CommandCoordinator {
    pub fn new(catalog: CommandCatalog) -> Self {
        Self {
            catalog,
            pending: BTreeMap::new(),
            running: BTreeMap::new(),
        }
    }
    /// Reject an incompatible edit without partially publishing the replacement.
    pub fn publish(&mut self, catalog: CommandCatalog) -> Result<Vec<CommandResult>, &'static str> {
        for (id, next) in &catalog.0 {
            if let Some(old) = self.catalog.0.get(id) {
                if next.revision < old.revision || (next.revision == old.revision && old != next) {
                    return Err("incompatible command revision");
                }
            }
        }
        let mut retired = Vec::new();
        self.pending.retain(|id, p| {
            let current = catalog.0.get(&p.command) == Some(&p.definition);
            if !current {
                retired.push(CommandResult {
                    invocation: *id,
                    status: Status::Unavailable,
                    code: None,
                });
            }
            current
        });
        self.catalog = catalog;
        Ok(retired)
    }
    pub fn begin(&mut self, command: &str, route: Route) -> Result<InvocationId, CommandResult> {
        self.reserve(command, route, |_, _| Ok(None))
    }

    /// Resolve declarations in the snapshot of the *selected* logical owner. The host
    /// supplies that owner's node and permission check, and must advance its route
    /// revision when registrations or eligibility change.
    pub fn begin_declared(
        &mut self,
        doc: &CemDocument,
        invoker: AstNodeId,
        route: Route,
        owner_node: impl FnOnce(&Owner) -> Option<AstNodeId>,
        mut eligible: impl FnMut(AstNodeId) -> bool,
    ) -> Result<InvocationId, CommandResult> {
        let declaration = doc
            .get(invoker)
            .filter(|node| element_named(node, "cem-command"));
        let command = declaration
            .and_then(|node| attr(doc, node, "command"))
            .and_then(|name| name.strip_prefix("--"))
            .unwrap_or("");
        self.reserve(command, route, |owner, definition| {
            let target =
                match declaration.and_then(|node| literal_attribute(doc, node, "commandfor")) {
                    Some(None | Some("")) => return Err(SelectionError::Unavailable),
                    Some(value) => value,
                    None => None,
                };
            let provider = owner_node(owner)
                .and_then(|id| doc.get(id))
                .ok_or(SelectionError::Unavailable)?;
            let mut handlers = Vec::new();
            let mut target_matches = 0;
            // Cardinality belongs to the declaring owner, before target or eligibility filtering.
            if definition.single_recipient
                && children(doc, provider, "cem-command-handler")
                    .filter(|node| attr(doc, node, "name") == Some(command))
                    .nth(1)
                    .is_some()
            {
                return Err(SelectionError::DuplicateHandler);
            }
            for node in children(doc, provider, "cem-command-handler") {
                let CemAstNode::Element { node_id: id, .. } = *node else {
                    unreachable!()
                };
                let matches_name = attr(doc, node, "name") == Some(command);
                if let Some(target) = target {
                    if attr(doc, node, "id") != Some(target) {
                        continue;
                    }
                    target_matches += 1;
                }
                if !matches_name || !eligible(id) {
                    continue;
                }
                let procedure = attr(doc, node, "procedure")
                    .filter(|name| !name.is_empty())
                    .ok_or(SelectionError::Unavailable)?;
                handlers.push(Handler {
                    node: id,
                    procedure: procedure.into(),
                });
            }
            if handlers.is_empty() || target.is_some() && target_matches != 1 {
                return Err(SelectionError::Unavailable);
            }
            Ok(Some(handlers))
        })
    }

    fn reserve(
        &mut self,
        command: &str,
        route: Route,
        select: impl FnOnce(&Owner, &Definition) -> Result<Option<Vec<Handler>>, SelectionError>,
    ) -> Result<InvocationId, CommandResult> {
        static NEXT: AtomicU64 = AtomicU64::new(1);
        let invocation = InvocationId(
            NEXT.fetch_update(Ordering::Relaxed, Ordering::Relaxed, |n| n.checked_add(1))
                .expect("invocation ID space exhausted"),
        );
        let refusal = |status| CommandResult {
            invocation,
            status,
            code: None,
        };
        let definition = self
            .catalog
            .0
            .get(command)
            .ok_or_else(|| refusal(Status::Unavailable))?;
        let owner = route.provider().map_err(refusal)?;
        if self.pending.values().any(|p| {
            p.command == command
                && p.route.instance == route.instance
                && p.route.context == route.context
        }) || self.running.values().any(|r| {
            r.command == command && r.instance == route.instance && r.context == route.context
        }) {
            return Err(refusal(Status::Unavailable));
        }
        self.pending.insert(
            invocation,
            Pending {
                handlers: select(owner, definition).map_err(|reason| CommandResult {
                    invocation,
                    status: Status::Unavailable,
                    code: match reason {
                        SelectionError::DuplicateHandler => Some("duplicate-handler"),
                        SelectionError::Unavailable => None,
                    },
                })?,
                command: command.into(),
                definition: definition.clone(),
                route,
            },
        );
        Ok(invocation)
    }
    pub fn cancel(&mut self, invocation: InvocationId) -> Option<CommandResult> {
        self.pending.remove(&invocation).map(|_| CommandResult {
            invocation,
            status: Status::Cancelled,
            code: None,
        })
    }

    /// Consume the ticket before entering host code. Retries, foreign IDs and late cancels
    /// cannot claim or publish another result. Read the route again after synchronous guards.
    pub fn dispatch(
        &mut self,
        invocation: InvocationId,
        parameters: Parameters,
        current: impl Fn() -> Option<Route>,
        mut guard: impl FnMut(&Owner) -> bool,
        execute: impl FnOnce(&Owner, AdmittedParameters<'_>) -> Result<(), ()>,
    ) -> Option<CommandResult> {
        if self.pending.get(&invocation)?.handlers.is_some() {
            return None;
        }
        let pending = self.pending.remove(&invocation)?;
        let status = (|| {
            if let Err(status) = pending.validate(&parameters, &current, &mut guard) {
                return status;
            }
            let fields = &pending.definition.fields;
            let Ok(endpoint) = pending.route.provider() else {
                return Status::Unavailable;
            };
            match execute(
                endpoint,
                AdmittedParameters {
                    fields,
                    values: &parameters,
                },
            ) {
                Ok(()) => Status::Succeeded,
                Err(()) => Status::Failed,
            }
        })();
        Some(CommandResult {
            invocation,
            status,
            code: None,
        })
    }

    /// Start each pinned procedure once. An accepted start is settled later with
    /// finish_delivery. Immediate start failures count toward the same terminal result.
    pub fn dispatch_declared(
        &mut self,
        invocation: InvocationId,
        parameters: Parameters,
        current: impl Fn() -> Option<Route>,
        mut guard: impl FnMut(&Owner) -> bool,
        mut start: impl FnMut(DeliveryId, &Handler, AdmittedParameters<'_>) -> Result<(), ()>,
    ) -> Option<CommandResult> {
        self.pending.get(&invocation)?.handlers.as_ref()?;
        let pending = self.pending.remove(&invocation)?;
        if let Err(status) = pending.validate(&parameters, &current, &mut guard) {
            return Some(CommandResult {
                invocation,
                status,
                code: None,
            });
        }
        let handlers = pending.handlers.expect("checked declared invocation");
        let mut running = Running {
            command: pending.command,
            instance: pending.route.instance,
            context: pending.route.context,
            remaining: BTreeSet::new(),
            failed: false,
        };
        for handler in handlers {
            if current().as_ref() != Some(&pending.route) {
                if running.remaining.is_empty() && !running.failed {
                    return Some(CommandResult {
                        invocation,
                        status: Status::Unavailable,
                        code: None,
                    });
                }
                running.failed = true;
                break;
            }
            let id = DeliveryId {
                invocation,
                handler: handler.node,
            };
            let args = AdmittedParameters {
                fields: &pending.definition.fields,
                values: &parameters,
            };
            match start(id, &handler, args) {
                Ok(()) => {
                    running.remaining.insert(handler.node);
                }
                Err(()) => running.failed = true,
            }
        }
        if running.remaining.is_empty() {
            return Some(CommandResult {
                invocation,
                status: Status::Failed,
                code: None,
            });
        }
        self.running.insert(invocation, running);
        None
    }

    /// Only an outstanding receipt changes state. Repeated and late completions are inert.
    pub fn finish_delivery(
        &mut self,
        id: DeliveryId,
        result: Result<(), ()>,
    ) -> Option<CommandResult> {
        let running = self.running.get_mut(&id.invocation)?;
        if !running.remaining.remove(&id.handler) {
            return None;
        }
        running.failed |= result.is_err();
        if !running.remaining.is_empty() {
            return None;
        }
        let status = if running.failed {
            Status::Failed
        } else {
            Status::Succeeded
        };
        self.running.remove(&id.invocation);
        Some(CommandResult {
            invocation: id.invocation,
            status,
            code: None,
        })
    }
}

impl Pending {
    fn validate(
        &self,
        parameters: &Parameters,
        current: &impl Fn() -> Option<Route>,
        guard: &mut impl FnMut(&Owner) -> bool,
    ) -> Result<(), Status> {
        let valid = || current().as_ref() == Some(&self.route);
        if !valid() {
            return Err(Status::Unavailable);
        }
        let fields = &self.definition.fields;
        if fields
            .iter()
            .any(|(k, f)| f.required && !parameters.contains_key(k))
            || parameters
                .iter()
                .any(|(k, v)| !fields.get(k).is_some_and(|f| f.accepts(v)))
        {
            return Err(Status::Failed);
        }
        for owner in self.route.owners.iter().rev().filter(|o| o.guarded) {
            if !guard(owner) {
                return Err(Status::Cancelled);
            }
            if !valid() {
                return Err(Status::Unavailable);
            }
        }
        Ok(())
    }
}

/// Private and native fields are available only to the endpoint. Observers can receive
/// the scalar projection; it never owns a retained document or sensitive string.
pub struct AdmittedParameters<'a> {
    fields: &'a BTreeMap<String, Field>,
    values: &'a Parameters,
}
impl AdmittedParameters<'_> {
    pub fn endpoint_values(&self) -> &Parameters {
        self.values
    }
    pub fn public_scalars(&self) -> BTreeMap<&str, &Value> {
        self.values
            .iter()
            .filter_map(|(k, v)| match v {
                ParameterValue::Scalar(value) if !self.fields[k].private => {
                    Some((k.as_str(), value))
                }
                _ => None,
            })
            .collect()
    }
}
