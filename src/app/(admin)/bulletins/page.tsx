"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Radio, Switch } from "@mantine/core";
import { useApiResource } from "@/components/use-api";
import {
  BULLETIN_AUTO_REFRESH_MS,
  BULLETIN_FILTER_OPTIONS,
  BULLETIN_PAGE_SIZE,
  PROCESSING_SOURCE_LABELS,
  STATUS_LABELS,
  type BulletinDetailDto,
  type BulletinFilterStatusDto,
} from "@/components/api-types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { List, ListItem } from "@/components/ui/List";
import { Pagination } from "@/components/ui/Pagination";
import { Feedback } from "@/components/ui/Feedback";
import { StatusBadge } from "@/components/status-badge";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { clampPage } from "@/components/pagination-model";
import styles from "./records.module.css";

function formatTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

interface BulletinsResponse {
  items: BulletinDetailDto[];
  total: number;
}

export default function BulletinsPage() {
  const [status, setStatus] = useState<"" | BulletinFilterStatusDto>("");
  const [page, setPage] = useState(0);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const offset = page * BULLETIN_PAGE_SIZE;
  const params = new URLSearchParams();
  params.set("limit", String(BULLETIN_PAGE_SIZE));
  params.set("offset", String(offset));
  if (status) params.set("status", status);
  const path = `/api/bulletins?${params.toString()}`;

  const { data, error, loading, reload } = useApiResource<BulletinsResponse>(
    path,
    autoRefresh ? { refreshMs: BULLETIN_AUTO_REFRESH_MS } : {},
  );

  // 数据缩减（例如筛选后的记录被清理）导致页码越界时，在渲染期收敛到最后一个有效页。
  const total = data?.total ?? null;
  if (total !== null) {
    const clamped = clampPage(page, total, BULLETIN_PAGE_SIZE);
    if (clamped !== page) setPage(clamped);
  }
  const safePage =
    total === null ? page : clampPage(page, total, BULLETIN_PAGE_SIZE);

  function changeStatus(value: string) {
    const option = BULLETIN_FILTER_OPTIONS.find(
      (item) => (item.value || "all") === value,
    );
    if (!option) return;
    setStatus(option.value);
    setPage(0);
  }

  return (
    <div className={`page ${styles.page}`}>
      <PageHeader
        title="线报记录"
        lead="查看建立基线后收到的线报及处理结果。"
      />

      <div className={styles.workspace}>
        <aside className={styles.filters} aria-labelledby="bulletin-filter-heading">
          <Radio.Group
            label={
              <h2 id="bulletin-filter-heading" className={styles.filterHeading}>
                状态筛选
              </h2>
            }
            name="bulletin-status"
            value={status || "all"}
            onChange={changeStatus}
            size="sm"
          >
            <div className={styles.filterOptions}>
              {BULLETIN_FILTER_OPTIONS.map((option) => (
                <Radio
                  key={option.value}
                  value={option.value || "all"}
                  label={option.label}
                  className={styles.filterOption}
                  classNames={{
                    body: styles.filterBody,
                    labelWrapper: styles.filterLabelWrapper,
                    label: styles.filterLabel,
                  }}
                />
              ))}
            </div>
          </Radio.Group>
          <div className={styles.refreshControls}>
            <Switch
              size="sm"
              checked={autoRefresh}
              onChange={(event) => setAutoRefresh(event.currentTarget.checked)}
              label="自动刷新（5 秒）"
            />
            <Button
              variant="default"
              size="sm"
              loading={loading && Boolean(data)}
              onClick={() => void reload()}
            >
              刷新
            </Button>
          </div>
        </aside>

        <Section
          title={status ? STATUS_LABELS[status] : "全部记录"}
          className={styles.results}
          description={
            status === "uncertain"
              ? "信息不足或未通过匹配确认。"
              : status === "failed"
                ? "模型或调用异常，需查看线报详情确认原因。"
                : undefined
          }
          actions={data ? <span className={styles.total}>共 {data.total} 条</span> : undefined}
        >
          {error ? <Feedback kind="error">加载失败：{error}</Feedback> : null}
          {loading && !data ? (
            <Feedback kind="loading">正在加载…</Feedback>
          ) : null}

          {data && data.items.length === 0 ? (
            <p className="empty">
              {status
                ? "当前筛选下没有记录，可切换其它状态查看。"
                : "暂无记录。首次启动会先建立基线，只处理之后出现的新线报。"}
            </p>
          ) : null}

          {data && data.items.length > 0 ? (
            <List>
              {data.items.map((item) => {
                const price = item.bulletin.price;

                return (
                  <ListItem key={item.bulletin.id} className={styles.record}>
                    <div className={styles.recordHead}>
                      <Link
                        className={`list-title ${styles.recordTitle}`}
                        href={`/bulletins/${item.bulletin.id}`}
                      >
                        <span>{item.bulletin.title}</span>
                        <ArrowRightIcon />
                      </Link>
                      <StatusBadge status={item.status}>
                        {STATUS_LABELS[item.status]}
                      </StatusBadge>
                    </div>
                    <div className={`list-meta ${styles.recordMeta}`}>
                      <span>{item.bulletin.sourceNs}</span>
                      {item.bulletin.category ? <span>{item.bulletin.category}</span> : null}
                      <span>{formatTime(item.bulletin.publishedAt)}</span>
                      {price === null ? null : <span>来源标价 {price} 元</span>}
                      <span>
                        命中需求：
                        {item.matchedNeeds.length ? item.matchedNeeds.join("、") : "—"}
                      </span>
                      {item.processing?.screeningSource ? (
                        <span>{PROCESSING_SOURCE_LABELS[item.processing.screeningSource]}</span>
                      ) : null}
                    </div>
                  </ListItem>
                );
              })}
            </List>
          ) : null}

          {data && data.total > 0 ? (
            <Pagination
              page={safePage}
              total={data.total}
              pageSize={BULLETIN_PAGE_SIZE}
              onPage={setPage}
              unit="条"
            />
          ) : null}
        </Section>
      </div>
    </div>
  );
}
