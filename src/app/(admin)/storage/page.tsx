"use client";

import { useState } from "react";
import { Button, Modal, NumberInput, Switch } from "@mantine/core";
import { useApiResource } from "@/components/use-api";
import { apiSend, errorMessage } from "@/components/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { Feedback } from "@/components/ui/Feedback";
import type {
  StorageDataDto,
  CleanupResultDto,
  VacuumResultDto,
} from "@/components/api-types";
import styles from "./storage.module.css";

function formatDateTime(iso: string | null): string {
  if (!iso) return "暂无记录";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "暂无记录" : date.toLocaleString();
}

export default function StorageSettingsPage() {
  const { data, error, loading, reload } = useApiResource<StorageDataDto>(
    "/api/settings/storage",
    { refreshMs: 30000 },
  );

  // 表单状态：支持用户本地修改；若未修改过则回退到服务端数据
  const [retentionDaysInput, setRetentionDaysInput] = useState<
    number | string | null
  >(null);
  const [autoCleanupInput, setAutoCleanupInput] = useState<boolean | null>(
    null,
  );
  const [cleanOnlyUnmatchedInput, setCleanOnlyUnmatchedInput] = useState<
    boolean | null
  >(null);

  const retentionDays =
    retentionDaysInput ?? data?.settings.retentionDays ?? 30;
  const autoCleanupEnabled =
    autoCleanupInput ?? data?.settings.autoCleanupEnabled ?? true;
  const cleanOnlyUnmatched =
    cleanOnlyUnmatchedInput ?? data?.settings.cleanOnlyUnmatched ?? false;

  const [saving, setSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [saveErrorMsg, setSaveErrorMsg] = useState<string | null>(null);

  // 清理操作状态
  const [cleaning, setCleaning] = useState(false);
  const [cleanupModalOpen, setCleanupModalOpen] = useState(false);
  const [cleanupResult, setCleanupResult] = useState<CleanupResultDto | null>(
    null,
  );
  const [cleanupError, setCleanupError] = useState<string | null>(null);

  // 整理空间 (VACUUM) 状态
  const [vacuuming, setVacuuming] = useState(false);
  const [vacuumResult, setVacuumResult] = useState<VacuumResultDto | null>(
    null,
  );

  const [vacuumError, setVacuumError] = useState<string | null>(null);

  // 保存设置
  async function handleSaveSettings() {
    setSaving(true);
    setSaveSuccessMsg(null);
    setSaveErrorMsg(null);
    try {
      const parsedDays =
        typeof retentionDays === "number"
          ? retentionDays
          : parseInt(String(retentionDays), 10);
      await apiSend<StorageDataDto>("/api/settings/storage", "PUT", {
        retentionDays: Number.isNaN(parsedDays) ? 0 : parsedDays,
        autoCleanupEnabled,
        cleanOnlyUnmatched,
      });
      setSaveSuccessMsg("存储设置已保存。");
      setRetentionDaysInput(null);
      setAutoCleanupInput(null);
      setCleanOnlyUnmatchedInput(null);
      await reload();
    } catch (caught) {
      setSaveErrorMsg(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  // 手动执行清理
  async function handleExecuteCleanup() {
    setCleaning(true);
    setCleanupError(null);
    setCleanupResult(null);
    try {
      const parsedDays =
        typeof retentionDays === "number"
          ? retentionDays
          : parseInt(String(retentionDays), 10);
      const res = await apiSend<CleanupResultDto>(
        "/api/settings/storage/cleanup",
        "POST",
        {
          retentionDays: Number.isNaN(parsedDays) ? 0 : parsedDays,
          cleanOnlyUnmatched,
        },
      );
      setCleanupResult(res);
      setCleanupModalOpen(false);
      await reload();
    } catch (caught) {
      setCleanupError(`清理失败：${errorMessage(caught)}`);
    } finally {
      setCleaning(false);
    }
  }

  // 手动执行 VACUUM
  async function handleExecuteVacuum() {
    setVacuuming(true);
    setVacuumError(null);
    setVacuumResult(null);
    try {
      const res = await apiSend<VacuumResultDto>(
        "/api/settings/storage/vacuum",
        "POST",
        {},
      );
      setVacuumResult(res);
      await reload();
    } catch (caught) {
      setVacuumError(`整理数据库空间失败：${errorMessage(caught)}`);
    } finally {
      setVacuuming(false);
    }
  }

  const header = (
    <PageHeader
      title="存储设置"
      lead="查看数据库占用，设置历史线报的保留期限。"
      actions={
        <Button
          variant="default"
          size="sm"
          onClick={() => void reload()}
          loading={loading}
        >
          刷新
        </Button>
      }
    />
  );

  if (error && !data) {
    return (
      <div className="page">
        {header}
        <Feedback kind="error">加载存储设置失败：{error}</Feedback>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="page">
        {header}
        <Feedback kind="loading">正在加载存储与空间统计…</Feedback>
      </div>
    );
  }

  const { settings, stats } = data;

  return (
    <div className="page">
      {header}

      {error ? (
        <Feedback kind="error">
          刷新失败：{error}（下方为上次成功数据）
        </Feedback>
      ) : null}

      <div className={styles.workspace}>
        <section
          className={styles.monitor}
          aria-labelledby="storage-monitor-title"
        >
          <div>
            <h2 id="storage-monitor-title">存储空间占用</h2>
            <dl className={styles.capacity}>
              <div className={styles.capacityTotal}>
                <dt>总占用</dt>
                <dd>{stats.totalSizeFormatted}</dd>
              </div>
              <div>
                <dt>SQLite 主库</dt>
                <dd>{stats.dbSizeFormatted}</dd>
              </div>
              <div>
                <dt>WAL 临时日志</dt>
                <dd>{stats.walSizeFormatted}</dd>
              </div>
            </dl>
            <p className={styles.metricNote}>总占用包括主库、WAL 与 SHM。</p>
            <p className={styles.dbPath}>主库路径 {stats.dbPath}</p>
          </div>

          <div className={styles.records}>
            <h3>数据规模</h3>
            <dl className={styles.counts}>
              <div>
                <dt>历史线报</dt>
                <dd>{stats.tableCounts.bulletins}</dd>
              </div>
              <div>
                <dt>超期可清理</dt>
                <dd
                  className={stats.expiredBulletinsCount > 0 ? "warning" : undefined}
                >
                  {stats.expiredBulletinsCount}
                </dd>
              </div>
              <div>
                <dt>模型评估</dt>
                <dd>{stats.tableCounts.evaluations}</dd>
              </div>
              <div>
                <dt>消息投递</dt>
                <dd>{stats.tableCounts.deliveries}</dd>
              </div>
              <div>
                <dt>模型请求</dt>
                <dd>{stats.tableCounts.jevRequests}</dd>
              </div>
            </dl>
            <p className={styles.metricNote}>可清理数量按已保存的策略统计。</p>
          </div>
        </section>

        <div className={styles.settings}>
          <Section title="自动清理策略">
            <form
              className={`stack form-narrow ${styles.policyForm}`}
              onSubmit={(event) => {
                event.preventDefault();
                if (!saving) void handleSaveSettings();
              }}
            >
              <NumberInput
                label="历史线报保留天数"
                description="线报入库超过该天数后可清理。设置为 0 则跳过清理。"
                value={retentionDays}
                onChange={setRetentionDaysInput}
                min={0}
                max={3650}
                className={styles.retention}
              />

              <Switch
                label="开启后台周期性自动清理"
                description="后台 Worker 每小时扫描一次，分批清理超期线报及其附属记录。"
                checked={autoCleanupEnabled}
                onChange={(e) => setAutoCleanupInput(e.currentTarget.checked)}
              />

              <Switch
                label="仅清理未命中的线报"
                description="保留已明确命中需求或已生成通知投递的线报。"
                checked={cleanOnlyUnmatched}
                onChange={(e) =>
                  setCleanOnlyUnmatchedInput(e.currentTarget.checked)
                }
              />

              <div className={styles.policyActions}>
                <Button type="submit" loading={saving}>
                  保存策略设置
                </Button>
                <p>
                  上次清理 {formatDateTime(settings.lastCleanupAt)}
                  {settings.lastCleanedCount !== null &&
                  settings.lastCleanedCount !== undefined
                    ? `（清理了 ${settings.lastCleanedCount} 条）`
                    : ""}
                </p>
              </div>
              {saveSuccessMsg ? (
                <Feedback kind="success">{saveSuccessMsg}</Feedback>
              ) : null}
              {saveErrorMsg ? (
                <Feedback kind="error">{saveErrorMsg}</Feedback>
              ) : null}
            </form>
          </Section>

          <Section title="手动维护">
            <div className={styles.maintenance}>
              <div className={styles.maintenanceRow}>
                <div>
                  <h3>立即清理超期数据</h3>
                  <p>
                    按表单中的保留天数（{retentionDays} 天）和匹配条件，删除超期线报及相关记录。
                  </p>
                </div>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    setCleanupError(null);
                    setCleanupModalOpen(true);
                  }}
                  disabled={
                    cleaning ||
                    (stats.expiredBulletinsCount === 0 &&
                      Number(retentionDays) > 0)
                  }
                >
                  确认清理范围…
                </Button>
              </div>
              {cleanupResult ? (
                <Feedback kind="success">
                  已清理 <strong>{cleanupResult.cleanedBulletins}</strong> 条超期线报，
                  同时删除 {cleanupResult.cleanedEvaluations} 条评估和{" "}
                  {cleanupResult.cleanedDeliveries} 条投递，耗时{" "}
                  {cleanupResult.durationMs} 毫秒。
                </Feedback>
              ) : null}
            </div>

            <div className={styles.maintenance}>
              <div className={styles.maintenanceRow}>
                <div>
                  <h3>整理数据库碎片（VACUUM）</h3>
                  <p>重整 SQLite 文件，回收已经闲置的磁盘空间。</p>
                </div>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => void handleExecuteVacuum()}
                  loading={vacuuming}
                >
                  整理磁盘空间
                </Button>
              </div>
              {vacuumResult ? (
                <Feedback kind="success">
                  VACUUM 已完成，释放{" "}
                  <strong>{vacuumResult.savedFormatted}</strong> 磁盘空间。
                </Feedback>
              ) : null}
              {vacuumError ? <Feedback kind="error">{vacuumError}</Feedback> : null}
            </div>
          </Section>
        </div>
      </div>

      {/* 确认清理 Modal */}
      <Modal
        opened={cleanupModalOpen}
        onClose={() => setCleanupModalOpen(false)}
        title="确认清理历史线报"
        centered
        closeOnClickOutside={!cleaning}
        closeOnEscape={!cleaning}
        closeButtonProps={{ disabled: cleaning }}
      >
        <div className="stack">
          {Number(retentionDays) === 0 ? (
            <p className={styles.dialogText}>保留天数为 0，这次将跳过清理。</p>
          ) : (
            <>
              <p className={styles.dialogText}>
                即将清理入库时间早于 <strong>{retentionDays} 天前</strong>的历史线报。
                {cleanOnlyUnmatched
                  ? "已命中需求或已生成通知投递的线报将保留。"
                  : "所有超期线报都在清理范围内，包括已命中的记录。"}
              </p>
              <p className={styles.dialogText}>
                线报及其评估结果、处理流水和投递明细会被永久删除。
              </p>
            </>
          )}
          {cleanupError ? <Feedback kind="error">{cleanupError}</Feedback> : null}
          <div className={`row ${styles.dialogActions}`}>
            <Button
              variant="default"
              size="sm"
              data-autofocus
              disabled={cleaning}
              onClick={() => setCleanupModalOpen(false)}
            >
              取消
            </Button>
            <Button
              color="red"
              size="sm"
              onClick={() => void handleExecuteCleanup()}
              loading={cleaning}
            >
              确认立即清理
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
