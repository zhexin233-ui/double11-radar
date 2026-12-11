"use client";

import { useState } from "react";
import {
  Button,
  Fieldset,
  PasswordInput,
  Radio,
  Switch,
  TextInput,
} from "@mantine/core";
import { apiSend, errorMessage } from "@/components/api-client";
import { useApiResource } from "@/components/use-api";
import type {
  NotifyConfigDto,
  SecretStateDto,
  TestResultDto,
} from "@/components/api-types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Feedback } from "@/components/ui/Feedback";
import { StatusBadge } from "@/components/status-badge";
import styles from "./push.module.css";

type SecretAction = "keep" | "replace" | "clear";
type Channel = "bark" | "feishu";

function secretStateLabel(state: SecretStateDto) {
  if (state.unreadable) return "无法解密";
  return state.configured ? "已配置" : "未配置";
}

function ChannelStatus(props: {
  channel: Channel;
  label: string;
  enabled: boolean;
  credentials: string[];
}) {
  return (
    <a className={styles.channelLink} href={`#push-${props.channel}`}>
      <span className={styles.channelNameRow}>
        <strong>{props.label}</strong>
        <StatusBadge status={props.enabled ? "succeeded" : "baseline"}>
          {props.enabled ? "已启用" : "已停用"}
        </StatusBadge>
      </span>
      <span className={styles.channelCredentials}>
        {props.credentials.join(" · ")}
      </span>
      <span className={styles.channelArrow} aria-hidden="true">↓</span>
    </a>
  );
}

function SecretField(props: {
  label: string;
  state: SecretStateDto;
  action: SecretAction;
  value: string;
  onAction: (action: SecretAction) => void;
  onValue: (value: string) => void;
  placeholder: string;
}) {
  return (
    <Fieldset
      variant="unstyled"
      className={styles.secretField}
      legend={
        <>
          {props.label}{" "}
          <span className={styles.secretState}>
            {secretStateLabel(props.state)}
            {props.state.unreadable
              ? "（加密密钥可能已变更）"
              : props.state.masked && ` ${props.state.masked}`}
          </span>
        </>
      }
    >
      <div className="stack">
        <Radio.Group
          value={props.action}
          onChange={(next) => props.onAction(next as SecretAction)}
          aria-label={`${props.label}处理方式`}
        >
          <div className="row">
            <Radio value="keep" label="保留原值" />
            <Radio value="replace" label="替换" />
            <Radio value="clear" label="清除" />
          </div>
        </Radio.Group>
        {props.action === "replace" ? (
          <PasswordInput
            placeholder={props.placeholder}
            aria-label={props.placeholder}
            value={props.value}
            onChange={(event) => props.onValue(event.currentTarget.value)}
          />
        ) : null}
      </div>
    </Fieldset>
  );
}

function PushForm(props: {
  view: NotifyConfigDto;
  saved: boolean;
  onSaveStart: () => void;
  onSaved: () => void;
}) {
  const [barkEnabled, setBarkEnabled] = useState(props.view.config.bark.enabled);
  const [barkServer, setBarkServer] = useState(props.view.config.bark.serverUrl);
  const [deviceKeyAction, setDeviceKeyAction] = useState<SecretAction>("keep");
  const [deviceKey, setDeviceKey] = useState("");

  const [feishuEnabled, setFeishuEnabled] = useState(
    props.view.config.feishu.enabled,
  );
  const [keywordPrefix, setKeywordPrefix] = useState(
    props.view.config.feishu.keywordPrefix,
  );
  const [signingEnabled, setSigningEnabled] = useState(
    props.view.config.feishu.signingEnabled,
  );
  const [webhookAction, setWebhookAction] = useState<SecretAction>("keep");
  const [webhook, setWebhook] = useState("");
  const [signingAction, setSigningAction] = useState<SecretAction>("keep");
  const [signingSecret, setSigningSecret] = useState("");
  const [pendingAction, setPendingAction] = useState<Channel | "save" | null>(
    null,
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [testNotice, setTestNotice] = useState<{
    channel: Channel;
    kind: "success" | "error";
    text: string;
  } | null>(null);

  async function test(channel: Channel) {
    if (pendingAction) return;
    setPendingAction(channel);
    setTestNotice(null);
    const label = channel === "bark" ? "Bark" : "飞书";
    try {
      const result = await apiSend<TestResultDto>("/api/settings/notify/test", "POST", {
        channel,
      });
      setTestNotice(
        result.ok
          ? {
              channel,
              kind: "success",
              text: `${label} 测试发送成功（接口返回成功，不代表设备已读）。`,
            }
          : {
              channel,
              kind: "error",
              text: `${label} 测试发送失败：${result.error ?? "未知原因"}${
                result.bizCode ? `（业务码 ${result.bizCode}）` : ""
              }`,
            },
      );
    } catch (caught) {
      setTestNotice({
        channel,
        kind: "error",
        text: `${label} 测试发送失败：${errorMessage(caught)}`,
      });
    } finally {
      setPendingAction(null);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (pendingAction) return;
    setPendingAction("save");
    setSaveError(null);
    setTestNotice(null);
    props.onSaveStart();
    try {
      const bark: Record<string, unknown> = {
        enabled: barkEnabled,
        serverUrl: barkServer,
      };
      if (deviceKeyAction === "clear") bark.deviceKey = { clear: true };
      else if (deviceKeyAction === "replace") bark.deviceKey = deviceKey;

      const feishu: Record<string, unknown> = {
        enabled: feishuEnabled,
        keywordPrefix,
        signingEnabled,
      };
      if (webhookAction === "clear") feishu.webhook = { clear: true };
      else if (webhookAction === "replace") feishu.webhook = webhook;
      if (signingAction === "clear") feishu.signingSecret = { clear: true };
      else if (signingAction === "replace") feishu.signingSecret = signingSecret;

      await apiSend<NotifyConfigDto>("/api/settings/notify", "PUT", {
        bark,
        feishu,
      });
      props.onSaved();
    } catch (caught) {
      setSaveError(errorMessage(caught));
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <form className={styles.form} onSubmit={save}>
      <section className={styles.channel} aria-labelledby="push-bark">
        <div className={styles.channelControls}>
          <h2 className="anchor-target" id="push-bark" tabIndex={-1}>
            Bark
          </h2>
          <Switch
            checked={barkEnabled}
            onChange={(event) => setBarkEnabled(event.currentTarget.checked)}
            label="启用 Bark 推送"
          />
          <div>
            <Button
              type="button"
              variant="default"
              size="sm"
              loading={pendingAction === "bark"}
              disabled={pendingAction !== null && pendingAction !== "bark"}
              onClick={() => void test("bark")}
            >
              测试 Bark
            </Button>
          </div>
          {testNotice?.channel === "bark" ? (
            <Feedback kind={testNotice.kind}>{testNotice.text}</Feedback>
          ) : null}
        </div>
        <div className={`stack form-narrow ${styles.channelFields}`}>
          <TextInput
            type="url"
            label="服务地址"
            value={barkServer}
            onChange={(event) => setBarkServer(event.currentTarget.value)}
          />
          <SecretField
            label="设备 Key"
            state={props.view.bark.deviceKey}
            action={deviceKeyAction}
            value={deviceKey}
            onAction={setDeviceKeyAction}
            onValue={setDeviceKey}
            placeholder="Bark 设备 Key"
          />
        </div>
      </section>

      <section className={styles.channel} aria-labelledby="push-feishu">
        <div className={styles.channelControls}>
          <h2 className="anchor-target" id="push-feishu" tabIndex={-1}>
            飞书群机器人
          </h2>
          <Switch
            checked={feishuEnabled}
            onChange={(event) => setFeishuEnabled(event.currentTarget.checked)}
            label="启用飞书推送"
          />
          <div>
            <Button
              type="button"
              variant="default"
              size="sm"
              loading={pendingAction === "feishu"}
              disabled={pendingAction !== null && pendingAction !== "feishu"}
              onClick={() => void test("feishu")}
            >
              测试飞书
            </Button>
          </div>
          {testNotice?.channel === "feishu" ? (
            <Feedback kind={testNotice.kind}>{testNotice.text}</Feedback>
          ) : null}
        </div>
        <div className={`stack form-narrow ${styles.channelFields}`}>
          <SecretField
            label="Webhook 地址"
            state={props.view.feishu.webhook}
            action={webhookAction}
            value={webhook}
            onAction={setWebhookAction}
            onValue={setWebhook}
            placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/..."
          />
          <Switch
            checked={signingEnabled}
            onChange={(event) => setSigningEnabled(event.currentTarget.checked)}
            label="开启签名校验（需同时配置签名密钥）"
          />
          <SecretField
            label="签名密钥"
            state={props.view.feishu.signingSecret}
            action={signingAction}
            value={signingSecret}
            onAction={setSigningAction}
            onValue={setSigningSecret}
            placeholder="飞书签名密钥"
          />
          <TextInput
            label="关键词前缀（可选）"
            description="写入通知标题，用于通过关键词校验。"
            value={keywordPrefix}
            onChange={(event) => setKeywordPrefix(event.currentTarget.value)}
            maxLength={100}
          />
        </div>
      </section>

      <div className={styles.saveArea}>
        {saveError ? <Feedback kind="error">{saveError}</Feedback> : null}
        {props.saved ? (
          <Feedback kind="success">推送渠道配置已保存。</Feedback>
        ) : null}
        <div className="row">
          <Button
            type="submit"
            loading={pendingAction === "save"}
            disabled={pendingAction !== null && pendingAction !== "save"}
          >
            保存两个渠道的配置
          </Button>
        </div>
      </div>
    </form>
  );
}

export default function PushPage() {
  const { data, error, loading, reload } = useApiResource<NotifyConfigDto>(
    "/api/settings/notify",
  );
  const [saved, setSaved] = useState(false);

  if (!data) {
    return (
      <div className="page">
        <PageHeader title="推送渠道" />
        {error ? (
          <>
            <Feedback kind="error">加载失败：{error}</Feedback>
            <div>
              <Button
                variant="default"
                loading={loading}
                onClick={() => void reload()}
              >
                重新加载
              </Button>
            </div>
          </>
        ) : (
          <Feedback kind="loading">正在加载推送渠道…</Feedback>
        )}
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        title="推送渠道"
        lead="命中的线报会发送到所有已启用渠道，投递失败时仅重试对应渠道。测试发送使用已保存的配置。"
      />

      {error ? (
        <Feedback kind="error">
          刷新失败：{error}（下方为上次成功数据）
        </Feedback>
      ) : null}

      <nav className={styles.channelNav} aria-label="推送渠道配置">
        <ChannelStatus
          channel="bark"
          label="Bark"
          enabled={data.config.bark.enabled}
          credentials={[`设备 Key ${secretStateLabel(data.bark.deviceKey)}`]}
        />
        <ChannelStatus
          channel="feishu"
          label="飞书群机器人"
          enabled={data.config.feishu.enabled}
          credentials={[
            `Webhook ${secretStateLabel(data.feishu.webhook)}`,
            ...(data.config.feishu.signingEnabled
              ? [`签名密钥${secretStateLabel(data.feishu.signingSecret)}`]
              : []),
          ]}
        />
      </nav>

      <PushForm
        key={data.version}
        view={data}
        saved={saved}
        onSaveStart={() => setSaved(false)}
        onSaved={() => {
          setSaved(true);
          void reload();
        }}
      />
    </div>
  );
}
