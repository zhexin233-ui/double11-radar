"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@mantine/core";
import { apiSend, errorMessage } from "@/components/api-client";
import { useApiResource } from "@/components/use-api";
import {
  ALERT_DISPATCH_LABELS,
  ALERT_DELIVERY_LABELS,
  deliveryLabel,
  type StatusDto,
} from "@/components/api-types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { TableScroll } from "@/components/ui/TableScroll";
import { Feedback } from "@/components/ui/Feedback";
import { ActivityIcon } from "@/components/ui/Icons";
import styles from "./status.module.css";

function formatTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function jobKindLabel(kind: string): string {
  switch (kind) {
    case "evaluate":
      return "判断";
    case "screen_batch":
      return "预筛";
    case "analyze":
      return "深度核验";
    default:
      return "投递";
  }
}

export default function StatusPage() {
  const { data: status, error, loading, reload } = useApiResource<StatusDto>(
    "/api/status",
    { refreshMs: 15000 },
  );
  const [retryingKey, setRetryingKey] = useState<string | null>(null);
  const [retryFeedback, setRetryFeedback] = useState<{
    location: "current" | "history";
    kind: "success" | "error";
    text: string;
  } | null>(null);

  async function handleRetryJobs(location: "current" | "history", id?: string) {
    const key = id ?? "__all__";
    setRetryingKey(key);
    setRetryFeedback(null);
    try {
      const result = await apiSend<{ retried: number }>(
        "/api/jobs/retry",
        "POST",
        id ? { id } : {},
      );
      setRetryFeedback({
        location,
        kind: "success",
        text:
          result.retried > 0
            ? `已重新入队 ${result.retried} 条失败任务，后台将尽快重跑。`
            : "当前没有可重试的失败任务。",
      });
      await reload();
    } catch (err) {
      setRetryFeedback({
        location,
        kind: "error",
        text: `重试失败任务出错：${errorMessage(err)}`,
      });
    } finally {
      setRetryingKey(null);
    }
  }

  const header = (
    <PageHeader
      title="运行状态"
      actions={
        <Button
          variant="default"
          size="sm"
          loading={loading && Boolean(status)}
          onClick={() => void reload()}
        >
          刷新
        </Button>
      }
    />
  );

  if (error && !status) {
    return (
      <div className="page">
        {header}
        <Feedback kind="error">加载状态失败：{error}</Feedback>
      </div>
    );
  }

  if (!status) {
    return (
      <div className="page">
        {header}
        <Feedback kind="loading">正在加载…</Feedback>
      </div>
    );
  }

  const { worker, channels, jobs, counts } = status;
  const hasRecentJobs = status.recentFailedJobs.length > 0;
  const bulkRetry = (location: "current" | "history") =>
    jobs.dead > 0 ? (
      <Button
        variant="default"
        size="xs"
        loading={retryingKey === "__all__"}
        disabled={retryingKey !== null}
        onClick={() => void handleRetryJobs(location)}
      >
        重试全部失败任务（{jobs.dead}）
      </Button>
    ) : undefined;

  return (
    <div className="page">
      {header}

      {error ? (
        <Feedback kind="error">
          刷新失败：{error}（当前显示上次成功加载的数据）
        </Feedback>
      ) : null}

      <div className={styles.workspace}>
        <div className={styles.primary}>
          <section
            className={styles.health}
            data-health={status.processingHealthy ? "normal" : "error"}
            aria-labelledby="processing-health"
          >
            <div>
              <h2 id="processing-health">
                <span className={styles.indicator}>
                  <ActivityIcon size={22} />
                </span>
                {status.processingHealthy ? "后台运行正常" : "后台处理故障"}
              </h2>
              {status.processingHealthy ? null : (
                <p role="alert">请检查后台进程、频道采集和失败任务。</p>
              )}
            </div>
            <dl>
              <dt>上次匹配</dt>
              <dd>{formatTime(counts.lastMatchedAt)}</dd>
            </dl>
          </section>

          <Section
            title="待处理异常"
            className={styles.incidents}
            actions={jobs.activeDead > 0 ? bulkRetry("current") : undefined}
          >
            {retryFeedback?.location === "current" ? (
              <Feedback kind={retryFeedback.kind}>{retryFeedback.text}</Feedback>
            ) : null}
            {!worker.heartbeatFresh ? (
              <p className={styles.heartbeat}>后台进程心跳未更新。</p>
            ) : null}

            <dl className={styles.incidentCounts}>
              <div>
                <dt>未恢复的失败任务</dt>
                <dd className={jobs.activeDead > 0 ? "error" : undefined}>
                  {jobs.activeDead}
                </dd>
              </div>
              <div>
                <dt>采集报错频道</dt>
                <dd className={channels.stats.failing > 0 ? "error" : undefined}>
                  {channels.stats.failing}
                </dd>
              </div>
            </dl>
            {jobs.activeDead > 0 && hasRecentJobs ? (
              <a href="#recent-failed-jobs">查看最近失败任务</a>
            ) : null}

            {channels.failing.length > 0 ? (
              <Section
                title="频道错误"
                headingLevel={3}
                actions={<Link href="/channels">管理采集频道</Link>}
              >
                <TableScroll label="频道错误列表" minTableWidth={520}>
                  <table>
                    <thead>
                      <tr>
                        <th>频道</th>
                        <th>错误</th>
                        <th>时间</th>
                      </tr>
                    </thead>
                    <tbody>
                      {channels.failing.map((channel) => (
                        <tr key={channel.id}>
                          <td>{channel.name}</td>
                          <td className="error small">{channel.lastError}</td>
                          <td className="small mono">
                            {formatTime(channel.lastErrorAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableScroll>
              </Section>
            ) : null}
          </Section>
        </div>

        <aside className={styles.diagnostics} aria-label="运行统计与诊断">
          <Section title="运行计数">
            <dl className={styles.metrics}>
              <div>
                <dt>明确匹配线报</dt>
                <dd>{counts.matchedBulletins.toLocaleString("zh-CN")}</dd>
              </div>
              <div>
                <dt>待确认线报</dt>
                <dd>{counts.uncertainBulletins.toLocaleString("zh-CN")}</dd>
              </div>
              <div>
                <dt>处理失败线报</dt>
                <dd className={counts.failedEvaluations > 0 ? "error" : undefined}>
                  {counts.failedEvaluations.toLocaleString("zh-CN")}
                </dd>
              </div>
              <div>
                <dt>通知总数</dt>
                <dd>{counts.notificationCount.toLocaleString("zh-CN")}</dd>
              </div>
            </dl>
          </Section>

          <Section title="后台进程">
            <dl className="facts">
              <dt>心跳</dt>
              <dd className="mono">{formatTime(worker.lastHeartbeatAt)}</dd>
              <dt>启动时间</dt>
              <dd className="mono">{formatTime(worker.workerStartedAt)}</dd>
              <dt>最后采集</dt>
              <dd className="mono">{formatTime(worker.lastCollectAt)}</dd>
              <dt>最后判断</dt>
              <dd className="mono">{formatTime(worker.lastEvaluateAt)}</dd>
              <dt>最后投递</dt>
              <dd className="mono">{formatTime(worker.lastDeliverAt)}</dd>
              <dt>采集限流</dt>
              <dd className={worker.rateLimitBackoffUntil ? "warning" : "muted"}>
                {worker.rateLimitBackoffUntil
                  ? `已暂停采集至 ${formatTime(worker.rateLimitBackoffUntil)}（额度剩余 ${worker.rateLimitRemaining ?? "未知"}）`
                  : worker.rateLimitRemaining === null
                    ? "未观察到限流头"
                    : `额度剩余 ${worker.rateLimitRemaining}`}
              </dd>
              <dt>最近错误</dt>
              <dd className={worker.lastError ? "error" : "muted"}>
                {worker.lastError ?? "无"}
                {worker.lastErrorAt ? `（${formatTime(worker.lastErrorAt)}）` : ""}
              </dd>
            </dl>
          </Section>

          <Section title="采集与任务">
            <dl className="facts">
              <dt>频道总数</dt>
              <dd className="mono">{channels.stats.total}</dd>
              <dt>已启用</dt>
              <dd className="mono">{channels.stats.selected}</dd>
              <dt>已建立基线</dt>
              <dd className="mono">{channels.stats.initialized}</dd>
              <dt>待处理任务</dt>
              <dd className="mono">
                {jobs.pending}（进行中 {jobs.leased}）
              </dd>
              <dt>失败任务总数</dt>
              <dd className={jobs.activeDead ? "mono error" : "mono"}>
                {jobs.dead > 0 && jobs.activeDead === 0
                  ? `${jobs.dead}（历史，已恢复）`
                  : jobs.dead}
              </dd>
            </dl>
          </Section>

          <Section title="投递状态">
            {Object.keys(counts.delivery).length === 0 ? (
              <p className="empty">暂无投递记录。</p>
            ) : (
              <dl className="facts">
                {Object.entries(counts.delivery).map(([state, value]) => (
                  <div key={state} style={{ display: "contents" }}>
                    <dt>{deliveryLabel(state)}</dt>
                    <dd className="mono">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Section>
        </aside>

        <div className={styles.history}>
          {hasRecentJobs || retryFeedback?.location === "history" ? (
            <Section
              title="最近失败任务"
              id="recent-failed-jobs"
              className="anchor-target"
              description="最多显示最近 10 条。后续同类型任务恢复成功后，仍可手动重试历史失败任务。"
              actions={jobs.activeDead === 0 ? bulkRetry("history") : undefined}
            >
              <div className="stack">
                {retryFeedback?.location === "history" ? (
                  <Feedback kind={retryFeedback.kind}>{retryFeedback.text}</Feedback>
                ) : null}
                {hasRecentJobs ? (
                  <TableScroll label="最近失败任务列表">
                    <table>
                      <thead>
                        <tr>
                          <th>类型</th>
                          <th>状态</th>
                          <th>尝试</th>
                          <th>错误</th>
                          <th>时间</th>
                          <th>操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {status.recentFailedJobs.map((job) => (
                          <tr key={job.id}>
                            <td>{jobKindLabel(job.kind)}</td>
                            <td>{job.status}</td>
                            <td className="mono">{job.attempts}</td>
                            <td className="small">{job.lastError}</td>
                            <td className="small mono">{formatTime(job.updatedAt)}</td>
                            <td>
                              {job.status === "dead" ? (
                                <Button
                                  variant="subtle"
                                  size="xs"
                                  loading={retryingKey === job.id}
                                  disabled={retryingKey !== null}
                                  onClick={() => void handleRetryJobs("history", job.id)}
                                >
                                  重试
                                </Button>
                              ) : (
                                <span className="muted small">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableScroll>
                ) : (
                  <p className="empty">暂无失败任务记录。</p>
                )}
              </div>
            </Section>
          ) : null}

          <Section
            title="系统密钥通知"
            description="最多显示 10 条密钥自动停用或重新启用事件。"
          >
            {status.systemAlerts.length === 0 ? (
              <p className="empty">暂无系统告警。</p>
            ) : (
              <TableScroll label="最近系统密钥通知">
                <table>
                  <thead>
                    <tr>
                      <th>模型渠道 / 密钥</th>
                      <th>事件 / 说明</th>
                      <th>发生时间</th>
                      <th>通知渠道状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {status.systemAlerts.map((alert) => (
                      <tr key={alert.id}>
                        <td>
                          {alert.channelName} / {alert.keyLabel}
                        </td>
                        <td className="small">
                          {alert.eventType === "key_auto_reenabled"
                            ? `已自动重新启用（此前连续 ${alert.consecutiveFailures} 次失败）`
                            : `连续 ${alert.consecutiveFailures} 次失败，已自动停用`}
                          <div className="muted">{alert.reason}</div>
                        </td>
                        <td className="small mono">{formatTime(alert.occurredAt)}</td>
                        <td className="small">
                          {ALERT_DISPATCH_LABELS[alert.dispatchStatus]}
                          {alert.deliveries.map((delivery) => (
                            <div key={delivery.channel}>
                              {delivery.channel === "bark" ? "Bark" : "飞书"}：
                              {ALERT_DELIVERY_LABELS[delivery.status]}（
                              {delivery.attempts}/5 次）
                              {delivery.lastError ? (
                                <div className="muted">{delivery.lastError}</div>
                              ) : null}
                            </div>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}
