"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button } from "@mantine/core";
import { apiSend, errorMessage } from "@/components/api-client";
import { formatStarRating } from "@/components/format";
import { useApiResource } from "@/components/use-api";
import {
  ANALYSIS_VERDICT_LABELS,
  DELIVERY_LABELS,
  EVALUATION_LABELS,
  EVALUATION_MODE_LABELS,
  PROCESSING_SOURCE_LABELS,
  STATUS_LABELS,
  parseProbabilityRecord,
  type AnalysisVerdictDto,
  type BulletinDetailDto,
} from "@/components/api-types";
import { Section } from "@/components/ui/Section";
import { PageHeader } from "@/components/ui/PageHeader";
import { TableScroll } from "@/components/ui/TableScroll";
import { Feedback } from "@/components/ui/Feedback";
import {
  MatchAssessment,
  MatchDecisionTrace,
} from "@/components/MatchAssessment";
import { StatusBadge } from "@/components/status-badge";
import { ArrowLeftIcon } from "@/components/ui/Icons";
import styles from "./detail.module.css";

type ActionFeedback = { kind: "success" | "error"; message: string };

function formatTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function BackToRecords() {
  return (
    <Link className="back-link" href="/bulletins">
      <ArrowLeftIcon />
      <span>返回线报记录</span>
    </Link>
  );
}

function unmatchedConclusion(detail: BulletinDetailDto) {
  switch (detail.status) {
    case "failed":
      return "本次判断存在处理失败。";
    case "uncertain":
      return (
        <>
          本次为待确认，不产生新的匹配通知。
          {detail.notification ? (
            <>
              <a href="#bulletin-deliveries">查看已有通知与投递</a>。
            </>
          ) : null}
        </>
      );
    case "pending":
      return "正在等待判断，暂无命中需求。";
    case "baseline":
      return "此线报用于建立基线，未进入判断流程。";
    default:
      return detail.processing?.stage === "filtered"
        ? (detail.processing.screeningReason ?? "该条未匹配本地规则，未调用 JEV。")
        : "没有命中任何启用需求。";
  }
}

export default function BulletinDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const {
    data: detail,
    error,
    reload,
  } = useApiResource<BulletinDetailDto>(`/api/bulletins/${id}`);
  const [analysisFeedback, setAnalysisFeedback] = useState<ActionFeedback | null>(null);
  const [deliveryFeedback, setDeliveryFeedback] = useState<ActionFeedback | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  async function triggerAnalyze() {
    setAnalyzing(true);
    setAnalysisFeedback(null);
    try {
      await apiSend(`/api/bulletins/${id}/analyze`, "POST", {});
      setAnalysisFeedback({ kind: "success", message: "二级深度核验已完成并更新简报。" });
      await reload();
    } catch (caught) {
      setAnalysisFeedback({ kind: "error", message: errorMessage(caught) });
    } finally {
      setAnalyzing(false);
    }
  }

  async function retry(deliveryId: string) {
    setBusyId(deliveryId);
    setDeliveryFeedback(null);
    try {
      await apiSend(`/api/deliveries/${deliveryId}/retry`, "POST", {});
      setDeliveryFeedback({ kind: "success", message: "已重新排队，worker 会按计划重试该渠道。" });
      await reload();
    } catch (caught) {
      setDeliveryFeedback({ kind: "error", message: errorMessage(caught) });
    } finally {
      setBusyId(null);
    }
  }

  if (!detail) {
    return (
      <div className={`page ${styles.page}`}>
        <div className={styles.heading}>
          <BackToRecords />
          <PageHeader title="线报详情" />
        </div>
        {error ? (
          <Feedback kind="error">加载失败：{error}</Feedback>
        ) : (
          <Feedback kind="loading">正在加载…</Feedback>
        )}
      </div>
    );
  }

  const { bulletin } = detail;
  const ratings = detail.analysis?.answer?.ratings;

  return (
    <div className={`page ${styles.page}`}>
      <div className={styles.heading}>
        <div className={styles.headingLinks}>
          <BackToRecords />
          <a href="#bulletin-source">来源与原文</a>
        </div>
        <PageHeader title={bulletin.title} />
      </div>

      {error ? (
        <Feedback kind="error">
          刷新失败：{error}（下方为上次成功数据）
        </Feedback>
      ) : null}

      <div className={styles.workspace}>
        <div className={styles.assessment}>
          <Section
            title="匹配结论"
            alt
            className={styles.conclusion}
            actions={<StatusBadge status={detail.status}>{STATUS_LABELS[detail.status]}</StatusBadge>}
          >
            <div className="stack">
              {detail.hasHistoricalMatched ? (
                <Feedback kind="notice">
                  含历史判定，未记录促销识别或未按当前策略重算；下方追溯字段仅适用于升级后新产生的判断。
                </Feedback>
              ) : null}
              {detail.matchedNeeds.length === 0 ? (
                <p className={styles.conclusionText}>
                  {unmatchedConclusion(detail)}
                </p>
              ) : (
                <div className="stack">
                  <p className={styles.conclusionText}>
                    命中需求：<strong>{detail.matchedNeeds.join("、")}</strong>
                  </p>
                  <p className={styles.explanationLabel}>程序生成的分类说明</p>
                  <pre>{detail.explanation}</pre>
                </div>
              )}
            </div>
          </Section>

          <Section
            title="逐需求判断"
            description={detail.evaluations.length ? "横向滚动查看完整判断依据和处理时间。" : undefined}
          >
            {detail.evaluations.length === 0 ? (
              <p className="empty">尚无判断记录（可能仍在队列中）。</p>
            ) : (
              <>
                <TableScroll label="逐需求判断列表" minTableWidth={1100}>
                  <table>
                    <thead>
                      <tr>
                        <th>需求</th>
                        <th className={styles.evidenceResult}>业务结果</th>
                        <th>两项原始判断 / 概率</th>
                        <th>程序判定</th>
                        <th>错误</th>
                        <th>时间</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.evaluations.map((evaluation) => {
                        const probabilities = parseProbabilityRecord(
                          evaluation.probabilities,
                        );
                        return (
                          <tr key={evaluation.id}>
                            <td>
                              <strong>{evaluation.needName}</strong>
                              <div className="muted small mono">
                                v{evaluation.needVersion}
                              </div>
                              {evaluation.needNote ? (
                                <div className="muted small">
                                  备注：{evaluation.needNote}
                                </div>
                              ) : null}
                            </td>
                            <td>
                              <StatusBadge status={evaluation.result}>
                                {EVALUATION_LABELS[evaluation.result]}
                              </StatusBadge>
                            </td>
                            <td>
                              <MatchAssessment
                                modelResult={evaluation.modelResult}
                                recorded={evaluation.decisionReason !== null}
                                probabilities={probabilities}
                                confidence={evaluation.confidence}
                                rawAnswer={evaluation.rawAnswer}
                                offerAssessment={evaluation.offerAssessment}
                              />
                            </td>
                            <td>
                              <MatchDecisionTrace
                                reason={evaluation.decisionReason}
                                policyVersion={evaluation.decisionPolicyVersion}
                                policy={evaluation.decisionPolicy}
                                matchedProbability={probabilities?.matched ?? null}
                                requestId={evaluation.jevRequestId}
                              />
                              <div className="muted small mono">
                                规则 {evaluation.ruleVersion} · 配置 v
                                {evaluation.configVersion}
                              </div>
                            </td>
                            <td className="small error">{evaluation.error ?? ""}</td>
                            <td className="small mono">
                              {formatTime(evaluation.updatedAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </TableScroll>
                <p className={styles.tableNote}>
                  置信度仅表示上游概率分布的集中程度。新判断须需求相关与该需求促销两项明确通过，且各自概率分布完整合法。历史策略按保存的快照展示。
                </p>
              </>
            )}
          </Section>

          <Section
            title="二级深度核验简报"
            actions={
              <Button
                size="compact-sm"
                variant="default"
                loading={analyzing}
                onClick={() => void triggerAnalyze()}
              >
                手动触发二级核验
              </Button>
            }
          >
            {analysisFeedback ? (
              <div className={styles.actionFeedback}>
                <Feedback kind={analysisFeedback.kind}>{analysisFeedback.message}</Feedback>
              </div>
            ) : null}
            {!detail.analysis ? (
              <p className="empty">
                暂无二级深度核验记录（可能未开启第二级，或该线报未进入二级核验）。
              </p>
            ) : (
              <div className={styles.analysis}>
                <div className={styles.analysisSummary}>
                  {detail.analysis.verdict ? (
                    <Badge
                      color={
                        (
                          {
                            recommended: "teal",
                            acceptable: "blue",
                            rejected: "red",
                            insufficient_info: "yellow",
                          } satisfies Record<AnalysisVerdictDto, string>
                        )[detail.analysis.verdict]
                      }
                      variant="light"
                    >
                      {ANALYSIS_VERDICT_LABELS[detail.analysis.verdict]}
                    </Badge>
                  ) : (
                    <Badge color="red" variant="light">
                      核验失败
                    </Badge>
                  )}
                  <span className="muted small mono">
                    模型：{detail.analysis.model} | 步数：{detail.analysis.stepsUsed} | 耗时：
                    {detail.analysis.durationMs}ms
                  </span>
                  {detail.analysis.fallbackNotified ? (
                    <Badge color="orange" variant="light">
                      已降级按一级原文推送
                    </Badge>
                  ) : null}
                </div>

                {detail.analysis.error ? (
                  <Feedback kind="error">{detail.analysis.error}</Feedback>
                ) : null}

                {ratings ? (
                  <div className="stack-sm">
                    <h3>量化评分</h3>
                    <dl className="facts">
                      {[
                        { label: "综合推荐", score: ratings.overall },
                        { label: "价格力度", score: ratings.priceValue },
                        { label: "需求契合", score: ratings.needMatch },
                        { label: "下单省心", score: ratings.orderEase },
                        { label: "低风险度", score: ratings.lowRisk },
                      ].map(({ label, score }) => (
                        <Fragment key={label}>
                          <dt>{label}</dt>
                          <dd>{formatStarRating(score)}</dd>
                        </Fragment>
                      ))}
                    </dl>
                  </div>
                ) : null}

                {detail.analysis.answer ? (
                  <dl className="facts">
                    <dt>核验摘要</dt>
                    <dd>{detail.analysis.answer.summary}</dd>

                    <dt>商品规格</dt>
                    <dd>{detail.analysis.answer.productName}</dd>

                    <dt>到手与折算单价</dt>
                    <dd className="mono">
                      {detail.analysis.answer.actualTotalPrice !== null
                        ? `${detail.analysis.answer.actualTotalPrice} 元`
                        : "未标明总价"}
                      {detail.analysis.answer.unitPrice !== null &&
                      detail.analysis.answer.unitLabel
                        ? ` · ${detail.analysis.answer.unitPrice} ${detail.analysis.answer.unitLabel}`
                        : ""}
                      {detail.analysis.answer.priceFormula ? (
                        <div className="muted small">
                          算式：{detail.analysis.answer.priceFormula}
                        </div>
                      ) : null}
                    </dd>

                    <dt>比价结论</dt>
                    <dd>
                      {detail.analysis.answer.priceComparison.conclusion}
                      {detail.analysis.answer.priceComparison.referencePrice !== null
                        ? `（参考价 ${detail.analysis.answer.priceComparison.referencePrice} 元${
                            detail.analysis.answer.priceComparison.source
                              ? ` · 来源：${detail.analysis.answer.priceComparison.source}`
                              : ""
                          }）`
                        : ""}
                    </dd>

                    {detail.analysis.answer.orderSteps.length > 0 ? (
                      <>
                        <dt>下单步骤</dt>
                        <dd>{detail.analysis.answer.orderSteps.join(" → ")}</dd>
                      </>
                    ) : null}

                    <dt>需求约束核对</dt>
                    <dd>
                      {detail.analysis.answer.requirementChecks.length === 0 ? (
                        <span className="muted">无</span>
                      ) : (
                        <ul className={styles.requirementChecks}>
                          {detail.analysis.answer.requirementChecks.map((rc, i) => (
                            <li key={i}>
                              <strong>{rc.needName}</strong>：
                              {rc.satisfied ? "满足" : "不满足"}（{rc.reason}）
                            </li>
                          ))}
                        </ul>
                      )}
                    </dd>

                    {detail.analysis.answer.risks.length > 0 ? (
                      <>
                        <dt>风险提示</dt>
                        <dd>{detail.analysis.answer.risks.join("；")}</dd>
                      </>
                    ) : null}
                  </dl>
                ) : null}

                <div className="muted small mono">
                  本次注入工具：
                  {detail.analysis.activeToolIds.length > 0
                    ? detail.analysis.activeToolIds.join(", ")
                    : "（无工具，纯单轮核验）"}
                </div>

                {detail.analysis.toolTrace.length > 0 ? (
                  <details>
                    <summary className="small muted">
                      查看工具调用轨迹（{detail.analysis.toolTrace.length} 次调用）
                    </summary>
                    <TableScroll label="工具调用轨迹">
                      <table>
                        <thead>
                          <tr>
                            <th>步数</th>
                            <th>工具</th>
                            <th>参数</th>
                            <th>状态</th>
                            <th>耗时</th>
                            <th>返回摘要</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detail.analysis.toolTrace.map((t, idx) => (
                            <tr key={idx}>
                              <td className="mono small">{t.step}</td>
                              <td className="mono small">{t.toolName}</td>
                              <td className={`mono small ${styles.toolArguments}`}>
                                {JSON.stringify(t.arguments)}
                              </td>
                              <td>
                                <Badge
                                  color={
                                    t.ok
                                      ? "teal"
                                      : t.infrastructureFailure
                                        ? "red"
                                        : "yellow"
                                  }
                                  variant="light"
                                >
                                  {t.ok
                                    ? "成功"
                                    : t.infrastructureFailure
                                      ? "基础设施故障"
                                      : "业务无结果"}
                                </Badge>
                              </td>
                              <td className="mono small">{t.durationMs}ms</td>
                              <td className={`small ${styles.toolPreview}`}>
                                {t.resultPreview}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </TableScroll>
                  </details>
                ) : null}
              </div>
            )}
          </Section>

          <Section title="投递状态" id="bulletin-deliveries" className={styles.deliveries}>
            {deliveryFeedback ? (
              <div className={styles.actionFeedback}>
                <Feedback kind={deliveryFeedback.kind}>{deliveryFeedback.message}</Feedback>
              </div>
            ) : null}
            {detail.notification ? (
              <p className={styles.deliveryNote}>
                通知创建于 {formatTime(detail.notification.createdAt)}
              </p>
            ) : null}
            {detail.deliveries.length === 0 ? (
              <p className="empty">
                没有渠道投递记录（可能两个渠道都关闭，或尚未命中）。
              </p>
            ) : (
              <TableScroll label="渠道投递列表">
                <table>
                  <thead>
                    <tr>
                      <th>渠道</th>
                      <th>状态</th>
                      <th>操作</th>
                      <th>尝试</th>
                      <th>HTTP / 业务码</th>
                      <th>失败原因</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.deliveries.map((delivery) => (
                      <tr key={delivery.id}>
                        <td>{delivery.channel === "bark" ? "Bark" : "飞书"}</td>
                        <td>
                          <StatusBadge status={delivery.status}>
                            {DELIVERY_LABELS[delivery.status]}
                          </StatusBadge>
                        </td>
                        <td>
                          {delivery.status === "succeeded" ? (
                            <span className="muted small">无需重试</span>
                          ) : (
                            <Button
                              variant="default"
                              size="compact-sm"
                              loading={busyId === delivery.id}
                              disabled={busyId !== null && busyId !== delivery.id}
                              onClick={() => void retry(delivery.id)}
                            >
                              重试该渠道
                            </Button>
                          )}
                        </td>
                        <td className="small mono">{delivery.attempts}</td>
                        <td className="small mono">
                          {delivery.httpStatus ?? "—"} / {delivery.bizCode ?? "—"}
                        </td>
                        <td className="small error">{delivery.error ?? ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            )}
          </Section>
        </div>
        <BulletinProvenance detail={detail} />
      </div>
    </div>
  );
}

function BulletinProvenance({ detail }: { detail: BulletinDetailDto }) {
  const { bulletin, processing } = detail;

  return (
    <aside className={styles.provenance} aria-label="线报来源与处理溯源">
      <Section title="来源与原文" id="bulletin-source" className={styles.source}>
        <dl className="facts">
          <dt>采集来源</dt>
          <dd>{bulletin.sourceNs}</dd>
          <dt>原始链接</dt>
          <dd className="mono">
            <a href={bulletin.url} target="_blank" rel="noreferrer">
              {bulletin.url}
            </a>
          </dd>
          <dt>来源品类</dt>
          <dd>{bulletin.category ?? "—"}</dd>
          <dt>品牌 / 商城</dt>
          <dd>
            {bulletin.brand ?? "—"} / {bulletin.mall ?? "—"}
          </dd>
          <dt>原文价格</dt>
          <dd>
            {bulletin.price === null
              ? "来源未提供"
              : `${bulletin.price} 元（来源标注，不代表券后实付）`}
          </dd>
          <dt>发布时间</dt>
          <dd className="mono">{formatTime(bulletin.publishedAt)}</dd>
        </dl>
        {bulletin.content ? (
          <div className={styles.sourceText}>
            <h3>正文</h3>
            <pre>{bulletin.content}</pre>
          </div>
        ) : null}
      </Section>

      {processing ? (
        <Section title="处理策略与批次" className={styles.trace}>
          <dl className="facts">
            <dt>判断模式</dt>
            <dd>{EVALUATION_MODE_LABELS[processing.evaluationMode]}</dd>
            <dt>处理阶段</dt>
            <dd className="mono">{processing.stage}</dd>
            {processing.screeningSource ? (
              <>
                <dt>过滤来源</dt>
                <dd>
                  {PROCESSING_SOURCE_LABELS[processing.screeningSource]}
                  {processing.matchedRuleIndex !== null
                    ? `（正则预筛命中第 ${processing.matchedRuleIndex + 1} 条规则）`
                    : ""}
                </dd>
              </>
            ) : null}
            {processing.screeningReason ? (
              <>
                <dt>说明</dt>
                <dd>{processing.screeningReason}</dd>
              </>
            ) : null}
            {processing.needSnapshotNames ? (
              <>
                <dt>批次需求快照</dt>
                <dd>{processing.needSnapshotNames.join("、") || "—"}</dd>
              </>
            ) : null}
            {processing.regexRuleCount !== null ? (
              <>
                <dt>正则规则数</dt>
                <dd className="mono">{processing.regexRuleCount}</dd>
              </>
            ) : null}
            {processing.gateRequestId ? (
              <>
                <dt>初筛请求 ID</dt>
                <dd className="mono">{processing.gateRequestId}</dd>
              </>
            ) : null}
            {processing.batchPartId ? (
              <>
                <dt>子批 ID</dt>
                <dd className="mono">{processing.batchPartId}</dd>
              </>
            ) : null}
          </dl>
        </Section>
      ) : null}
    </aside>
  );
}
