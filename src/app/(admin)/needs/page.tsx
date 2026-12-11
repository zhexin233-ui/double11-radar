"use client";

import { useRef, useState } from "react";
import { Button, Modal, Switch, TextInput, UnstyledButton } from "@mantine/core";
import { apiSend, errorMessage } from "@/components/api-client";
import { useApiResource } from "@/components/use-api";
import { type NeedDto, type NeedGroupDto } from "@/components/api-types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { List, ListItem } from "@/components/ui/List";
import { Feedback } from "@/components/ui/Feedback";
import { StatusBadge } from "@/components/status-badge";
import styles from "./needs.module.css";

function formatTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

interface GroupsResponse {
  groups: NeedGroupDto[];
}

interface NeedDraft {
  name: string;
  note: string;
}

type PendingDelete =
  | { kind: "group"; item: NeedGroupDto }
  | { kind: "need"; item: NeedDto };

const EMPTY_DRAFT: NeedDraft = { name: "", note: "" };

export default function NeedsPage() {
  const { data, error, loading, reload } = useApiResource<GroupsResponse>(
    "/api/need-groups?includeNeeds=true",
  );
  const [newGroupName, setNewGroupName] = useState("");
  const [groupFormOpen, setGroupFormOpen] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, NeedDraft>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const groupListHeading = useRef<HTMLHeadingElement>(null);
  const groupEditorHeading = useRef<HTMLHeadingElement>(null);
  const focusAfterDelete = useRef(false);

  const groups = data?.groups ?? [];
  const activeGroup = groups.find((group) => group.id === selectedGroupId) ?? groups[0];
  const needs = activeGroup?.needs ?? [];
  const emptyGroups = data !== null && groups.length === 0;
  const showGroupForm = groupFormOpen || emptyGroups;
  const draft = (activeGroup && drafts[activeGroup.id]) || EMPTY_DRAFT;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      await reload();
      return true;
    } catch (caught) {
      setActionError(errorMessage(caught));
      return false;
    } finally {
      setBusy(false);
    }
  }

  function focusEditor() {
    requestAnimationFrame(() => groupEditorHeading.current?.focus());
  }

  function openGroup(groupId: string) {
    setSelectedGroupId(groupId);
    setMobileEditorOpen(true);
    focusEditor();
  }

  function returnToGroups() {
    setMobileEditorOpen(false);
    requestAnimationFrame(() => groupListHeading.current?.focus());
  }

  function updateDraft(groupId: string, patch: Partial<NeedDraft>) {
    setDrafts((previous) => ({
      ...previous,
      [groupId]: { ...(previous[groupId] ?? EMPTY_DRAFT), ...patch },
    }));
  }

  function clearDraft(groupId: string) {
    setDrafts((previous) => {
      const next = { ...previous };
      delete next[groupId];
      return next;
    });
  }

  async function createGroup(event: React.FormEvent) {
    event.preventDefault();
    const name = newGroupName.trim();
    if (!name) return;
    const created = await run(async () => {
      const { group } = await apiSend<{ group: NeedGroupDto }>("/api/need-groups", "POST", { name });
      setSelectedGroupId(group.id);
      setNewGroupName("");
    });
    if (created) {
      setGroupFormOpen(false);
      setMobileEditorOpen(true);
      focusEditor();
    }
  }

  async function createNeed(groupId: string, event: React.FormEvent) {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) return;
    await run(async () => {
      await apiSend("/api/needs", "POST", {
        groupId,
        name,
        note: draft.note.trim(),
      });
      clearDraft(groupId);
    });
  }

  function patchGroup(groupId: string, patch: Partial<Pick<NeedGroupDto, "name" | "enabled">>) {
    void run(() => apiSend(`/api/need-groups/${groupId}`, "PATCH", patch));
  }

  function patchNeed(needId: string, patch: Partial<Pick<NeedDto, "name" | "note" | "enabled">>) {
    void run(() => apiSend(`/api/needs/${needId}`, "PATCH", patch));
  }

  function openDelete(target: PendingDelete) {
    setActionError(null);
    setPendingDelete(target);
  }

  function closeDelete() {
    setPendingDelete(null);
    setActionError(null);
  }

  async function confirmDelete(target: PendingDelete) {
    const resource = target.kind === "group" ? "need-groups" : "needs";
    if (!(await run(() => apiSend(`/api/${resource}/${target.item.id}`, "DELETE")))) return;
    if (target.kind === "group") {
      clearDraft(target.item.id);
      setSelectedGroupId(null);
      if (groups.length === 1) setMobileEditorOpen(false);
    }
    focusAfterDelete.current = true;
    closeDelete();
  }

  return (
    <div className="page">
      <PageHeader title="需求清单" />

      {error ? (
        <Feedback kind="error">
          {data ? `刷新失败：${error}（当前显示上次读取的分组）` : `加载失败：${error}`}
          <Button variant="subtle" size="xs" loading={loading} onClick={() => void reload()}>
            重试
          </Button>
        </Feedback>
      ) : null}
      {actionError && !pendingDelete ? <Feedback kind="error">{actionError}</Feedback> : null}

      <div className={styles.workspace} data-editor-open={mobileEditorOpen && Boolean(activeGroup)}>
        <section className={styles.groups} aria-labelledby="need-groups-heading">
          <div className={styles.groupListHeader}>
            <h2 id="need-groups-heading" ref={groupListHeading} tabIndex={-1}>需求分组</h2>
            {!emptyGroups ? (
              <Button
                variant="subtle"
                size="sm"
                aria-controls="new-need-group"
                aria-expanded={showGroupForm}
                onClick={() => setGroupFormOpen((previous) => !previous)}
              >
                新建分组
              </Button>
            ) : null}
          </div>

          <form
            id="new-need-group"
            className={styles.groupForm}
            hidden={!showGroupForm}
            onSubmit={createGroup}
          >
            <TextInput
              label="新分组名称"
              placeholder="例如日用百货"
              value={newGroupName}
              onChange={(event) => setNewGroupName(event.currentTarget.value)}
              maxLength={100}
              disabled={busy}
            />
            <Button type="submit" size="sm" loading={busy} disabled={!newGroupName.trim()}>
              创建分组
            </Button>
          </form>

          {loading && !data ? <Feedback kind="loading">正在加载需求分组…</Feedback> : null}
          {groups.length > 0 ? (
            <List className={styles.groupList}>
              {groups.map((group) => {
                const items = group.needs ?? [];
                const enabledCount = items.filter((need) => need.enabled).length;

                return (
                  <ListItem key={group.id} className={styles.groupRow}>
                    <UnstyledButton
                      className={styles.groupOption}
                      aria-current={group.id === activeGroup?.id ? "true" : undefined}
                      aria-controls="need-group-editor"
                      onClick={() => openGroup(group.id)}
                    >
                      <span>
                        <span className={styles.groupName}>{group.name}</span>
                        <span className={styles.groupSummary}>
                          {group.enabled
                            ? `${items.length} 项需求 · ${enabledCount} 项已生效`
                            : `${items.length} 项需求 · 分组已关闭`}
                        </span>
                      </span>
                      <span aria-hidden="true" className={styles.groupArrow}>›</span>
                    </UnstyledButton>
                  </ListItem>
                );
              })}
            </List>
          ) : null}
        </section>

        <section
          id="need-group-editor"
          className={styles.editor}
          aria-labelledby="need-editor-heading"
        >
          {activeGroup ? (
            <>
              <Button
                className={styles.mobileBack}
                variant="subtle"
                size="sm"
                onClick={returnToGroups}
              >
                ← 返回分组
              </Button>
              <div className={styles.editorHeader}>
                <h2 id="need-editor-heading" ref={groupEditorHeading} tabIndex={-1}>
                  {activeGroup.name}
                </h2>
                <div className={styles.editorMeta}>
                  <StatusBadge status={activeGroup.enabled ? "matched" : "baseline"}>
                    {activeGroup.enabled ? "分组已开启" : "分组已关闭"}
                  </StatusBadge>
                  <span>创建于 {formatTime(activeGroup.createdAt)}</span>
                </div>
              </div>

              <div className={styles.groupTools}>
                <TextInput
                  key={`${activeGroup.id}:${activeGroup.updatedAt}:name`}
                  label="分组名称"
                  defaultValue={activeGroup.name}
                  disabled={busy}
                  onBlur={(event) => {
                    const next = event.currentTarget.value.trim();
                    if (next && next !== activeGroup.name) {
                      patchGroup(activeGroup.id, { name: next });
                    } else if (!next) {
                      event.currentTarget.value = activeGroup.name;
                    }
                  }}
                />
                <div className={styles.groupActions}>
                  <Switch
                    size="sm"
                    label="参与判定"
                    checked={activeGroup.enabled}
                    disabled={busy}
                    onChange={(event) =>
                      patchGroup(activeGroup.id, { enabled: event.currentTarget.checked })
                    }
                  />
                  <Button
                    variant="subtle"
                    color="red"
                    size="sm"
                    disabled={busy}
                    onClick={() => openDelete({ kind: "group", item: activeGroup })}
                  >
                    删除分组
                  </Button>
                </div>
              </div>

              <Section title="添加需求" headingLevel={3} className={styles.editorSection}>
                <form
                  className={styles.needForm}
                  onSubmit={(event) => createNeed(activeGroup.id, event)}
                >
                  <TextInput
                    label="新需求名称"
                    placeholder="例如抽纸"
                    value={draft.name}
                    onChange={(event) => updateDraft(activeGroup.id, { name: event.currentTarget.value })}
                    maxLength={100}
                    disabled={busy}
                  />
                  <TextInput
                    label="备注（可选）"
                    placeholder="例如不要湿巾"
                    value={draft.note}
                    onChange={(event) => updateDraft(activeGroup.id, { note: event.currentTarget.value })}
                    maxLength={500}
                    disabled={busy}
                  />
                  <Button type="submit" loading={busy} disabled={!draft.name.trim()}>
                    添加需求
                  </Button>
                </form>
              </Section>

              <Section
                title={`组内需求（${needs.length}）`}
                headingLevel={3}
                className={styles.editorSection}
                description={activeGroup.enabled
                  ? "编辑名称和备注后，离开输入框即可保存。"
                  : "分组关闭期间，组内需求暂停参与判定。名称和备注仍可编辑。"}
              >
                {needs.length === 0 ? (
                  <p className="empty">该组暂无需求，可以在上方添加。</p>
                ) : (
                  <List>
                    {needs.map((need) => (
                      <ListItem key={need.id}>
                        <div className="list-body">
                          <div>
                            <TextInput
                              key={`${need.id}:${need.version}:name`}
                              defaultValue={need.name}
                              aria-label={`${need.name}的名称`}
                              disabled={busy}
                              variant="unstyled"
                              classNames={{ input: "list-title" }}
                              onBlur={(event) => {
                                const next = event.currentTarget.value.trim();
                                if (next && next !== need.name) {
                                  patchNeed(need.id, { name: next });
                                } else if (!next) {
                                  event.currentTarget.value = need.name;
                                }
                              }}
                            />
                            <TextInput
                              key={`${need.id}:${need.version}:note`}
                              defaultValue={need.note}
                              aria-label={`${need.name}的备注`}
                              placeholder="添加备注（可选）"
                              disabled={busy}
                              variant="unstyled"
                              classNames={{ input: "list-note" }}
                              onBlur={(event) => {
                                const note = event.currentTarget.value;
                                if (note !== need.note) patchNeed(need.id, { note });
                              }}
                            />
                            <div className="list-meta">
                              <span>v{need.version}</span>
                              <span>更新于 {formatTime(need.updatedAt)}</span>
                            </div>
                          </div>
                          <div className="list-trailing">
                            <Switch
                              size="sm"
                              checked={need.enabled}
                              disabled={busy}
                              aria-label={`${need.enabled ? "停用" : "启用"}需求 ${need.name}`}
                              onChange={(event) =>
                                patchNeed(need.id, { enabled: event.currentTarget.checked })
                              }
                            />
                            <Button
                              variant="subtle"
                              color="red"
                              size="sm"
                              disabled={busy}
                              aria-label={`删除需求 ${need.name}`}
                              onClick={() => openDelete({ kind: "need", item: need })}
                            >
                              删除
                            </Button>
                          </div>
                        </div>
                      </ListItem>
                    ))}
                  </List>
                )}
              </Section>
            </>
          ) : (
            <div className={styles.editorHeader}>
              <h2 id="need-editor-heading">组内需求</h2>
              {emptyGroups ? <p className="empty">创建分组后即可添加需求。</p> : null}
            </div>
          )}
        </section>
      </div>

      <Modal
        opened={pendingDelete !== null}
        onClose={closeDelete}
        onExitTransitionEnd={() => {
          if (!focusAfterDelete.current) return;
          focusAfterDelete.current = false;
          const heading = groupEditorHeading.current;
          if (heading?.getClientRects().length) heading.focus();
          else groupListHeading.current?.focus();
        }}
        title={pendingDelete?.kind === "group" ? "删除分组" : "删除需求"}
        closeOnEscape={!busy}
        closeOnClickOutside={!busy}
        withCloseButton={!busy}
        centered
      >
        <div className="stack">
          {pendingDelete?.kind === "group" ? (
            <>
              <p className={styles.deleteMessage}>
                删除分组「{pendingDelete.item.name}」及其中的 {pendingDelete.item.needs?.length ?? 0} 项需求？
              </p>
              <p className="muted small">历史判定记录会保留。</p>
            </>
          ) : (
            <p className={styles.deleteMessage}>
              删除需求「{pendingDelete?.item.name}」？历史判断记录会保留需求快照。
            </p>
          )}
          {actionError ? <Feedback kind="error">{actionError}</Feedback> : null}
          <div className={styles.deleteActions}>
            <Button variant="default" size="sm" disabled={busy} onClick={closeDelete} data-autofocus>
              取消
            </Button>
            <Button
              color="red"
              size="sm"
              loading={busy}
              onClick={() => {
                if (pendingDelete) void confirmDelete(pendingDelete);
              }}
            >
              确认删除
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
