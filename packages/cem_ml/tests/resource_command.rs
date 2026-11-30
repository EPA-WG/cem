use cem_ml::{
    events::cem::CemEventNormalizer,
    import::import_json_bytes,
    parser::{builder::CemAstBuilder, document::CemDocument, AstNodeId, CemAstNode},
    resource_command::*,
    source::{BytesSource, SourceId},
    tokenizer::cem::CemTokenizer,
};
use serde_json::json;
use std::{
    cell::{Cell, RefCell},
    collections::{BTreeMap, BTreeSet},
    sync::Arc,
};

const SAVE: &str = include_str!("../../cem-components/docs/examples/file-save-as.v1.cem");
const COPY: &str = "@doc cem-ml 1\n{manifest @version=1 | {command @id=editor.copy @revision=1 |}}";
fn document(source: &str) -> CemDocument {
    let bytes = BytesSource::new(SourceId(1), source.as_bytes().to_vec());
    let doc = CemAstBuilder::new(CemEventNormalizer::new(CemTokenizer::from_source(bytes))).build();
    assert!(
        !doc.diagnostics
            .iter()
            .any(|d| d.severity.is_hard_violation()),
        "{:?}",
        doc.diagnostics
    );
    doc
}

fn element_ids<'a>(doc: &'a CemDocument, name: &'a str) -> impl Iterator<Item = AstNodeId> + 'a {
    doc.iter().filter_map(move |n| match n {
        CemAstNode::Element {
            node_id,
            expanded_name,
            ..
        } if expanded_name.local_name == name => Some(*node_id),
        _ => None,
    })
}
fn catalog(source: &str) -> Result<CommandCatalog, &'static str> {
    let doc = document(source);
    let id = element_ids(&doc, "manifest").next().unwrap();
    CommandCatalog::from_manifest(&doc, id)
}
fn route() -> Route {
    Route {
        instance: 7,
        generation: 1,
        epoch: 2,
        context: 4,
        document_revision: 13,
        owners: vec![
            Owner {
                identity: 1,
                registration: 5,
                eligible: None,
                guarded: true,
            },
            Owner {
                identity: 2,
                registration: 6,
                eligible: Some(true),
                guarded: true,
            },
            Owner {
                identity: 3,
                registration: 7,
                eligible: Some(true),
                guarded: true,
            },
        ],
    }
}
fn save_parameters() -> Parameters {
    [
        (
            "contentType".into(),
            ParameterValue::Scalar(json!("text/markdown")),
        ),
        (
            "filePath".into(),
            ParameterValue::Scalar(json!("private.md")),
        ),
    ]
    .into()
}
#[test]
fn manifest_identity_and_atomic_revision_changes() {
    assert_eq!(
        catalog(&COPY.replace(
            " @revision=1 |}",
            " @revision=1 |} {command @id=editor.copy @revision=2 |}"
        ))
        .unwrap_err(),
        "duplicate command"
    );
    assert!(catalog(&COPY.replace("@version=1", "@version=9")).is_err());
    assert!(catalog(&SAVE.replace("@name=filePath", "@name=contentType")).is_err());
    let mut commands = CommandCoordinator::new(catalog(SAVE).unwrap());
    let ticket = commands.begin("file.save-as", route()).unwrap();
    let edit = SAVE.replace("@min-length=1", "@min-length=3");
    assert!(commands.publish(catalog(&edit).unwrap()).is_err());
    assert!(commands
        .publish(catalog(&SAVE.replace("Texte brut", "Texte simple")).unwrap())
        .unwrap()
        .is_empty());
    let changed = edit.replace("@kind=action @revision=1", "@kind=action @revision=2");
    assert_eq!(
        commands.publish(catalog(&changed).unwrap()).unwrap(),
        [CommandResult {
            invocation: ticket,
            status: Status::Unavailable,
            code: None,
        }]
    );
    assert!(commands
        .dispatch(
            ticket,
            save_parameters(),
            || Some(route()),
            |_| true,
            |_, _| panic!("retired schema")
        )
        .is_none());
    assert!(commands.publish(catalog(SAVE).unwrap()).is_err());
}
#[test]
fn save_as_validates_semantic_values_and_projects_only_public_fields() {
    let mut commands = CommandCoordinator::new(catalog(SAVE).unwrap());
    for (field, bad) in [
        ("contentType", json!("Texte brut")),
        ("contentType", json!(null)),
        ("filePath", json!("")),
        ("path", json!("extra")),
    ] {
        let mut params = save_parameters();
        params.insert(field.into(), ParameterValue::Scalar(bad));
        let id = commands.begin("file.save-as", route()).unwrap();
        assert_eq!(
            commands
                .dispatch(
                    id,
                    params,
                    || Some(route()),
                    |_| true,
                    |_, _| panic!("invalid values")
                )
                .unwrap()
                .status,
            Status::Failed
        );
    }
    let id = commands.begin("file.save-as", route()).unwrap();
    let result=commands.dispatch(id,save_parameters(),||Some(route()), |_|true, |owner,args|{
        assert_eq!(owner.identity,2);
        assert_eq!(args.public_scalars(),[("contentType",&json!("text/markdown"))].into());
        assert!(matches!(&args.endpoint_values()["filePath"],ParameterValue::Scalar(v) if v=="private.md"));
        Ok(())
    });
    assert_eq!(
        result,
        Some(CommandResult {
            invocation: id,
            status: Status::Succeeded,
            code: None,
        })
    );
}
#[test]
fn native_and_repeated_scalar_values_preserve_identity_and_types() {
    let source=COPY.replace("@revision=1 |}", "@revision=1 | {parameters | {parameter @name=doc @type=native @required=true} {parameter @name=n @type=number @repeated=true} {parameter @name=b @type=boolean} {parameter @name=z @type=null}}}");
    let mut commands = CommandCoordinator::new(catalog(&source).unwrap());
    let tree = import_json_bytes(br#"{"owned":true}"#, "memory:owned").unwrap();
    let weak = Arc::downgrade(&tree);
    let id = commands.begin("editor.copy", route()).unwrap();
    let params = [
        ("doc".into(), ParameterValue::Native(tree)),
        ("n".into(), ParameterValue::Scalar(json!([1234, 0]))),
        ("b".into(), ParameterValue::Scalar(json!(false))),
        ("z".into(), ParameterValue::Scalar(json!(null))),
    ]
    .into();
    assert_eq!(
        commands
            .dispatch(
                id,
                params,
                || Some(route()),
                |_| true,
                |_, args| {
                    let ParameterValue::Native(doc) = &args.endpoint_values()["doc"] else {
                        panic!()
                    };
                    assert!(Arc::ptr_eq(doc, &weak.upgrade().unwrap()));
                    assert_eq!(
                        args.public_scalars().keys().copied().collect::<Vec<_>>(),
                        ["b", "n", "z"]
                    );
                    Ok(())
                }
            )
            .unwrap()
            .status,
        Status::Succeeded
    );
    assert!(weak.upgrade().is_none());
    for params in [
        Parameters::new(),
        [("doc".into(), ParameterValue::Scalar(json!(1)))].into(),
        [
            (
                "doc".into(),
                ParameterValue::Native(import_json_bytes(b"1", "memory:test").unwrap()),
            ),
            ("n".into(), ParameterValue::Scalar(json!(["1.234"]))),
        ]
        .into(),
    ] {
        let id = commands.begin("editor.copy", route()).unwrap();
        assert_eq!(
            commands
                .dispatch(id, params, || Some(route()), |_| true, |_, _| panic!())
                .unwrap()
                .status,
            Status::Failed
        );
    }
}
#[test]
fn copy_replays_busy_and_cross_coordinator_results() {
    let mut commands = CommandCoordinator::new(catalog(COPY).unwrap());
    let mut other = CommandCoordinator::new(catalog(COPY).unwrap());
    let count = Cell::new(0);
    let mut issued = vec![];
    for _ in 0..2 {
        let id = commands.begin("editor.copy", route()).unwrap();
        issued.push(id);
        let busy = commands.begin("editor.copy", route()).unwrap_err();
        assert_ne!(busy.invocation, id);
        assert_eq!(busy.status, Status::Unavailable);
        assert!(other
            .dispatch(
                id,
                Parameters::new(),
                || Some(route()),
                |_| panic!(),
                |_, _| panic!()
            )
            .is_none());
        let result = commands.dispatch(
            id,
            Parameters::new(),
            || Some(route()),
            |_| true,
            |_, _| {
                count.set(count.get() + 1);
                Ok(())
            },
        );
        assert_eq!(
            result,
            Some(CommandResult {
                invocation: id,
                status: Status::Succeeded,
                code: None,
            })
        );
        assert!(commands
            .dispatch(
                id,
                Parameters::new(),
                || Some(route()),
                |_| panic!(),
                |_, _| panic!()
            )
            .is_none());
        assert!(commands.cancel(id).is_none());
    }
    assert_ne!(issued[0], issued[1]);
    assert_eq!(count.get(), 2);
}
#[test]
fn nearest_provider_guard_order_and_cancellation() {
    let mut commands = CommandCoordinator::new(catalog(COPY).unwrap());
    let mut r = route();
    r.owners[1].eligible = Some(false);
    assert_eq!(
        commands.begin("editor.copy", r.clone()).unwrap_err().status,
        Status::Unavailable
    );
    for owner in &mut r.owners {
        owner.eligible = None;
    }
    assert_eq!(
        commands.begin("editor.copy", r).unwrap_err().status,
        Status::Unhandled
    );
    let id = commands.begin("editor.copy", route()).unwrap();
    let guards = RefCell::new(vec![]);
    let result = commands.dispatch(
        id,
        Parameters::new(),
        || Some(route()),
        |g| {
            guards.borrow_mut().push(g.identity);
            g.identity != 2
        },
        |_, _| panic!("vetoed"),
    );
    assert_eq!(*guards.borrow(), [3, 2]);
    assert_eq!(
        result.unwrap(),
        CommandResult {
            invocation: id,
            status: Status::Cancelled,
            code: None,
        }
    );
    let id = commands.begin("editor.copy", route()).unwrap();
    assert_eq!(commands.cancel(id).unwrap().status, Status::Cancelled);
    assert!(commands
        .dispatch(
            id,
            Parameters::new(),
            || Some(route()),
            |_| panic!(),
            |_, _| panic!()
        )
        .is_none());
}
#[test]
fn stale_route_before_and_during_guards_never_claims() {
    let mut commands = CommandCoordinator::new(catalog(COPY).unwrap());
    for changed in 0..7 {
        let id = commands.begin("editor.copy", route()).unwrap();
        let mut current = route();
        match changed {
            0 => current.instance += 1,
            1 => current.generation += 1,
            2 => current.epoch += 1,
            3 => current.context += 1,
            4 => current.document_revision += 1,
            5 => current.owners[1].registration += 1,
            _ => current.owners[1].eligible = Some(false),
        }
        let revoked = Cell::new(false);
        assert_eq!(
            commands
                .dispatch(
                    id,
                    Parameters::new(),
                    || Some(if revoked.get() {
                        current.clone()
                    } else {
                        route()
                    }),
                    |_| {
                        revoked.set(true);
                        true
                    },
                    |_, _| panic!("stale pin")
                )
                .unwrap()
                .status,
            Status::Unavailable
        );
    }
    let id = commands.begin("editor.copy", route()).unwrap();
    assert_eq!(
        commands
            .dispatch(
                id,
                Parameters::new(),
                || None,
                |_| panic!("stale before guard"),
                |_, _| panic!()
            )
            .unwrap()
            .status,
        Status::Unavailable
    );
}

#[test]
fn overlapping_contexts_settle_in_reverse_order_and_reject_ambiguous_owners() {
    let mut commands = CommandCoordinator::new(catalog(COPY).unwrap());
    let first = commands.begin("editor.copy", route()).unwrap();
    let mut second_route = route();
    second_route.context += 1;
    let second = commands.begin("editor.copy", second_route.clone()).unwrap();
    assert_eq!(
        commands.dispatch(
            second,
            Parameters::new(),
            || Some(second_route.clone()),
            |_| true,
            |_, _| Err(())
        ),
        Some(CommandResult {
            invocation: second,
            status: Status::Failed,
            code: None,
        })
    );
    assert_eq!(
        commands.cancel(first),
        Some(CommandResult {
            invocation: first,
            status: Status::Cancelled,
            code: None,
        })
    );
    let mut ambiguous = route();
    ambiguous.owners.push(ambiguous.owners[1].clone());
    assert_eq!(
        commands.begin("editor.copy", ambiguous).unwrap_err().status,
        Status::Unavailable
    );
}

const BLINK: &str = r#"@doc cem-ml 1
{manifest @version=1 |
    {command @id=blink @revision=1}
    {editor |
        {cem-command-handler @name=blink @id=warning-blink @procedure=blink-red-1s}
        {cem-command-handler @name=blink @id=notice-blink @procedure=blink-blue-2s}
        {cem-menu-item @label="Blink both" | {cem-command @command=--blink}}
        {cem-menu-item @label="Blink warning" | {cem-command @command=--blink @commandfor=warning-blink}}
    }
    {editor | {cem-command-handler @name=blink @id=warning-blink @procedure=other-editor}}
}"#;

#[test]
fn blink_fans_out_once_and_commandfor_pins_only_red() {
    let doc = document(BLINK);
    let mut commands = CommandCoordinator::new(catalog(BLINK).unwrap());
    let local_editor = element_ids(&doc, "editor").next().unwrap();
    let invokers: Vec<_> = element_ids(&doc, "cem-command").collect();
    assert_eq!(invokers.len(), 2);
    let begin = |commands: &mut CommandCoordinator, invoker| {
        commands.begin_declared(
            &doc,
            invoker,
            route(),
            |owner| {
                assert_eq!(
                    owner.identity, 2,
                    "resolve registrations only at the nearest owner"
                );
                Some(local_editor)
            },
            |_| true,
        )
    };
    for (invoker, expected) in [(invokers[0], vec![1, 2]), (invokers[1], vec![1])] {
        let invocation = begin(&mut commands, invoker).unwrap();
        // The host starts both timers at virtual time zero and retains their receipts.
        let mut timers = BTreeMap::new();
        assert_eq!(
            commands.dispatch_declared(
                invocation,
                Parameters::new(),
                || Some(route()),
                |_| true,
                |delivery, handler, _| {
                    assert_eq!(delivery.invocation(), invocation);
                    let seconds = match handler.procedure.as_str() {
                        "blink-red-1s" => 1,
                        "blink-blue-2s" => 2,
                        unexpected => panic!("unexpected procedure: {unexpected}"),
                    };
                    assert!(timers.insert(seconds, delivery).is_none(), "started twice");
                    Ok(())
                }
            ),
            None
        );
        assert_eq!(timers.keys().copied().collect::<Vec<_>>(), expected);
        assert_eq!(
            timers.values().collect::<BTreeSet<_>>().len(),
            expected.len()
        );
        assert!(commands
            .dispatch_declared(
                invocation,
                Parameters::new(),
                || Some(route()),
                |_| true,
                |_, _, _| panic!("replayed activation")
            )
            .is_none());
        for (seconds, delivery) in timers {
            assert_eq!(
                begin(&mut commands, invoker).unwrap_err().status,
                Status::Unavailable,
                "busy until last timer"
            );
            let terminal = commands.finish_delivery(delivery, Ok(()));
            if Some(&seconds) == expected.last() {
                assert_eq!(
                    terminal,
                    Some(CommandResult {
                        invocation,
                        status: Status::Succeeded,
                        code: None,
                    })
                );
            } else {
                assert_eq!(terminal, None);
            }
            assert_eq!(
                commands.finish_delivery(delivery, Err(())),
                None,
                "duplicate receipt"
            );
        }
    }
}

#[test]
fn blink_rejects_unresolved_targets_and_keeps_partial_failure() {
    for target in ["missing", "", "notice-blink"] {
        // Last case repeats the receiver ID in the same owner.
        let source = BLINK
            .replace(
                "commandfor=warning-blink",
                &format!("commandfor=\"{target}\""),
            )
            .replace("id=warning-blink", "id=notice-blink");
        let doc = document(&source);
        let mut commands = CommandCoordinator::new(catalog(&source).unwrap());
        let target = element_ids(&doc, "cem-command").last().unwrap();
        let owner = element_ids(&doc, "editor").next();
        assert_eq!(
            commands
                .begin_declared(&doc, target, route(), |_| owner, |_| true)
                .unwrap_err()
                .status,
            Status::Unavailable
        );
    }
    let doc = document(BLINK);
    let mut commands = CommandCoordinator::new(catalog(BLINK).unwrap());
    let id = commands
        .begin_declared(
            &doc,
            element_ids(&doc, "cem-command").next().unwrap(),
            route(),
            |_| element_ids(&doc, "editor").next(),
            |_| true,
        )
        .unwrap();
    let mut first = None;
    assert!(commands
        .dispatch_declared(
            id,
            Parameters::new(),
            || Some(route()),
            |_| true,
            |delivery, handler, _| {
                if handler.procedure == "blink-red-1s" {
                    first = Some(delivery);
                    Ok(())
                } else {
                    Err(())
                }
            }
        )
        .is_none());
    assert_eq!(
        commands
            .finish_delivery(first.unwrap(), Ok(()))
            .unwrap()
            .status,
        Status::Failed
    );
}

#[test]
fn blink_rechecks_admission_before_each_start() {
    let doc = document(BLINK);
    let mut commands = CommandCoordinator::new(catalog(BLINK).unwrap());
    let owner = element_ids(&doc, "editor").next();
    let invoker = element_ids(&doc, "cem-command").next().unwrap();
    let id = commands
        .begin_declared(&doc, invoker, route(), |_| owner, |_| true)
        .unwrap();
    let revoked = Cell::new(false);
    let mut outstanding = None;
    assert!(commands
        .dispatch_declared(
            id,
            Parameters::new(),
            || (!revoked.get()).then(route),
            |_| true,
            |delivery, _, _| {
                assert!(outstanding.replace(delivery).is_none());
                revoked.set(true);
                Ok(())
            }
        )
        .is_none());
    assert_eq!(
        commands
            .finish_delivery(outstanding.unwrap(), Ok(()))
            .unwrap()
            .status,
        Status::Failed
    );

    let red = element_ids(&doc, "cem-command-handler").next().unwrap();
    let targeted = element_ids(&doc, "cem-command").last().unwrap();
    assert_eq!(
        commands
            .begin_declared(&doc, targeted, route(), |_| owner, |handler| handler != red)
            .unwrap_err()
            .status,
        Status::Unavailable
    );
    let id = commands
        .begin_declared(&doc, invoker, route(), |_| owner, |handler| handler != red)
        .unwrap();
    let mut blue = None;
    assert!(commands
        .dispatch_declared(
            id,
            Parameters::new(),
            || Some(route()),
            |_| true,
            |delivery, handler, _| {
                assert_eq!(handler.procedure, "blink-blue-2s");
                assert!(blue.replace(delivery).is_none());
                Ok(())
            }
        )
        .is_none());
    assert_eq!(
        commands
            .finish_delivery(blue.unwrap(), Ok(()))
            .unwrap()
            .status,
        Status::Succeeded
    );
}

#[test]
fn save_as_cardinality_is_checked_at_the_selected_owner_before_admission() {
    const EDITORS: &str = r#"@doc cem-ml 1
{shell |
    {editor | {cem-command-handler @id=save @name=file.save-as @procedure=save-a}}
    {editor | {cem-command-handler @id=save @name=file.save-as @procedure=save-b}}
    {cem-command @command=--file.save-as}
    {cem-command @command=--file.save-as @commandfor=save}
}"#;
    let mut coordinator = CommandCoordinator::new(catalog(SAVE).unwrap());
    let duplicate = document(&EDITORS.replace(
        "@procedure=save-a}",
        "@procedure=save-a}{cem-command-handler @name=file.save-as @procedure=second-a}",
    ));
    let editor_a = element_ids(&duplicate, "editor").next();
    for invoker in element_ids(&duplicate, "cem-command") {
        let refusal = coordinator
            .begin_declared(
                &duplicate,
                invoker,
                route(),
                |_| editor_a,
                |_| {
                    panic!(
                        "duplicate declarations must be diagnosed even before checking eligibility"
                    )
                },
            )
            .unwrap_err();
        assert_eq!(refusal.status, Status::Unavailable);
        assert_eq!(refusal.code, Some("duplicate-handler"));
        assert!(coordinator
            .dispatch_declared(
                refusal.invocation,
                save_parameters(),
                || Some(route()),
                |_| true,
                |_, _, _| panic!("rejected invocation reached an endpoint")
            )
            .is_none());
    }

    let siblings = document(EDITORS);
    let save = element_ids(&siblings, "cem-command").next().unwrap();
    for (editor, expected) in element_ids(&siblings, "editor").zip(["save-a", "save-b"]) {
        let mut local = route();
        local.instance = u64::from(editor);
        let id = coordinator
            .begin_declared(&siblings, save, local.clone(), |_| Some(editor), |_| true)
            .unwrap();
        let mut receipt = None;
        assert!(coordinator
            .dispatch_declared(
                id,
                save_parameters(),
                || Some(local.clone()),
                |_| true,
                |delivery, handler, _| {
                    assert_eq!(handler.procedure, expected);
                    assert!(receipt.replace(delivery).is_none());
                    Ok(())
                }
            )
            .is_none());
        assert_eq!(
            coordinator
                .finish_delivery(receipt.unwrap(), Ok(()))
                .unwrap()
                .status,
            Status::Succeeded
        );
    }
}
