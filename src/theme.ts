import {
  createTheme,
  virtualColor,
  type CSSVariablesResolver,
  type MantineColorsTuple,
} from "@mantine/core";

/** 深海蓝用于浅色实心控件，亮蓝用于深色实心控件。 */
const inkDark: MantineColorsTuple = [
  "#EEF6FF",
  "#DCECFB",
  "#BEDCF7",
  "#95C6EF",
  "#6DADE6",
  "#478FCC",
  "#276FAE",
  "#175C99",
  "#12518C",
  "#0C3B6B",
];

const inkLight: MantineColorsTuple = [
  "#162B43",
  "#1B3552",
  "#23476E",
  "#2F5D8B",
  "#3D79B3",
  "#5994CA",
  "#70A9DF",
  "#8DBCEF",
  "#A7D0FA",
  "#CAE5FF",
];

const ink = virtualColor({
  name: "ink",
  light: "inkDark",
  dark: "inkLight",
});

const slate: MantineColorsTuple = [
  "#F5F7FA",
  "#EDF1F6",
  "#DCE4ED",
  "#CDD7E3",
  "#ADBCCE",
  "#8799AE",
  "#66798F",
  "#536479",
  "#374A61",
  "#213247",
];

const darkSlate: MantineColorsTuple = [
  "#E3EBF5",
  "#C3CFDE",
  "#9DADC1",
  "#7F90A7",
  "#4E6079",
  "#34465D",
  "#26364B",
  "#1A2738",
  "#121C2B",
  "#0D1623",
];

const green: MantineColorsTuple = [
  "#EAF8F1",
  "#DAF0E5",
  "#AFE1C8",
  "#82CFA9",
  "#5AB78B",
  "#389C6D",
  "#238154",
  "#136741",
  "#0F5537",
  "#0D422D",
];

const amber: MantineColorsTuple = [
  "#FFF6E1",
  "#F9EAC6",
  "#F3D591",
  "#EABF60",
  "#DCA73A",
  "#BF8A22",
  "#9F6E14",
  "#83590E",
  "#6A470A",
  "#503508",
];

const red: MantineColorsTuple = [
  "#FFF0F0",
  "#FBE1E3",
  "#F7C2C7",
  "#F09DA6",
  "#E7808D",
  "#D45D6A",
  "#B94354",
  "#9D2C3F",
  "#862033",
  "#641526",
];

export const theme = createTheme({
  primaryColor: "ink",
  primaryShade: { light: 8, dark: 8 },
  autoContrast: true,
  luminanceThreshold: 0.45,
  defaultRadius: "sm",
  cursorType: "pointer",
  white: "#FFFFFF",
  black: "#101A29",
  fontSizes: {
    xs: "0.8125rem",
    sm: "0.8125rem",
    md: "0.9375rem",
    lg: "1.125rem",
    xl: "1.125rem",
  },
  fontFamily:
    '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif',
  fontFamilyMonospace:
    '"SF Mono", ui-monospace, "JetBrains Mono", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
  colors: {
    inkDark,
    inkLight,
    ink,
    gray: slate,
    dark: darkSlate,
    green,
    teal: green,
    yellow: amber,
    orange: amber,
    red,
  },
  components: {
    Button: {
      defaultProps: {
        radius: "sm",
      },
      styles: {
        root: {
          fontWeight: 500,
          letterSpacing: "0.005em",
          transition:
            "background-color 160ms var(--ease-out), border-color 160ms var(--ease-out), color 160ms var(--ease-out)",
        },
      },
    },
    TextInput: {
      defaultProps: {
        radius: "sm",
      },
      styles: {
        label: {
          fontSize: "0.8125rem",
          fontWeight: 500,
          marginBottom: "6px",
          color: "var(--studio-text)",
        },
        description: {
          fontSize: "0.8125rem",
          color: "var(--studio-muted)",
          marginBottom: "6px",
        },
      },
    },
    PasswordInput: {
      defaultProps: {
        radius: "sm",
      },
      styles: {
        label: {
          fontSize: "0.8125rem",
          fontWeight: 500,
          marginBottom: "6px",
          color: "var(--studio-text)",
        },
      },
    },
    NumberInput: {
      defaultProps: {
        radius: "sm",
      },
      styles: {
        label: {
          fontSize: "0.8125rem",
          fontWeight: 500,
          marginBottom: "6px",
          color: "var(--studio-text)",
        },
        description: {
          fontSize: "0.8125rem",
          color: "var(--studio-muted)",
          marginBottom: "6px",
        },
      },
    },
    Textarea: {
      defaultProps: {
        radius: "sm",
      },
      styles: {
        label: {
          fontSize: "0.8125rem",
          fontWeight: 500,
          marginBottom: "6px",
          color: "var(--studio-text)",
        },
      },
    },
    Select: {
      defaultProps: {
        radius: "sm",
      },
      styles: {
        label: {
          fontSize: "0.8125rem",
          fontWeight: 500,
          marginBottom: "6px",
          color: "var(--studio-text)",
        },
      },
    },
    Fieldset: {
      defaultProps: {
        radius: "md",
      },
      styles: {
        root: {
          borderColor: "var(--studio-border)",
          backgroundColor: "var(--studio-surface-subtle)",
          padding: "16px 18px",
        },
        legend: {
          fontSize: "0.8125rem",
          fontWeight: 600,
          letterSpacing: "0.02em",
          color: "var(--studio-text)",
          paddingInline: "6px",
        },
      },
    },
    Modal: {
      defaultProps: {
        radius: "md",
        overlayProps: {
          backgroundOpacity: 0.42,
          blur: 4,
        },
      },
      styles: {
        content: {
          backgroundColor: "var(--studio-surface)",
          border: "1px solid var(--studio-border)",
          boxShadow: "var(--studio-shadow-md)",
        },
        header: {
          backgroundColor: "var(--studio-surface)",
          borderBottom: "1px solid var(--studio-border)",
          padding: "18px 24px",
        },
        title: {
          fontSize: "1.125rem",
          fontWeight: 600,
          letterSpacing: "-0.015em",
          color: "var(--studio-ink)",
        },
        body: {
          padding: "20px 24px 24px",
        },
      },
    },
    Menu: {
      defaultProps: {
        radius: "md",
        shadow: "sm",
      },
      styles: {
        dropdown: {
          backgroundColor: "var(--studio-surface)",
          border: "1px solid var(--studio-border)",
          boxShadow: "var(--studio-shadow-sm)",
          padding: "4px",
        },
        item: {
          fontSize: "0.8125rem",
          borderRadius: "5px",
        },
      },
    },
    Tabs: {
      styles: {
        list: {
          borderBottom: "1px solid var(--studio-border)",
          gap: "4px",
        },
        tab: {
          fontSize: "0.8125rem",
          fontWeight: 500,
          padding: "10px 14px",
          borderRadius: 0,
          color: "var(--studio-muted)",
          transition: "color 160ms var(--ease-out), border-color 160ms var(--ease-out)",
        },
      },
    },
    Switch: {
      styles: {
        label: {
          fontSize: "0.8125rem",
          color: "var(--studio-text)",
          cursor: "pointer",
        },
        description: {
          fontSize: "0.8125rem",
          color: "var(--studio-muted)",
        },
      },
    },
    Radio: {
      styles: {
        label: {
          fontSize: "0.8125rem",
          color: "var(--studio-text)",
          cursor: "pointer",
        },
      },
    },
    Alert: {
      defaultProps: {
        radius: "sm",
      },
      styles: {
        root: {
          border: "1px solid var(--studio-border)",
          padding: "12px 16px",
        },
        message: {
          fontSize: "0.8125rem",
          lineHeight: 1.6,
        },
      },
    },
    Badge: {
      defaultProps: {
        radius: "sm",
      },
      styles: {
        root: {
          textTransform: "none",
          fontWeight: 500,
          letterSpacing: "0.01em",
        },
      },
    },
    Pagination: {
      defaultProps: {
        radius: "sm",
      },
    },
  },
});

// 文字与描边使用主题强调色，实心控件继续沿用虚拟色阶。
const secondaryInkVariants = {
  "--mantine-color-ink-light-color": "var(--studio-accent)",
  "--mantine-color-ink-light": "var(--studio-accent-soft)",
  "--mantine-color-ink-light-hover": "var(--studio-surface-hover)",
  "--mantine-color-ink-outline": "var(--studio-accent)",
  "--mantine-color-ink-outline-hover": "var(--studio-accent-soft)",
};

/** 注入 Mantine 与自定义 CSS 共用的双态令牌。 */
export const editorialCssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {
    "--studio-radius-sm": "6px",
    "--studio-radius-md": "10px",
  },
  light: {
    ...secondaryInkVariants,
    "--mantine-color-body": "#F0F4F9",
    "--mantine-color-text": "#253751",
    "--mantine-color-bright": "#14263C",
    "--mantine-color-dimmed": "#53667D",
    "--mantine-color-default": "#FFFFFF",
    "--mantine-color-default-hover": "#EAF1F9",
    "--mantine-color-default-color": "#203B5B",
    "--mantine-color-default-border": "#C6D3E2",
    "--mantine-color-placeholder": "#576C85",
    "--mantine-color-disabled": "#E6EDF4",
    "--mantine-color-disabled-color": "#5D7188",
    "--mantine-color-disabled-border": "#D5E0EB",
    "--mantine-color-error": "#A72F45",
    "--mantine-color-success": "#146141",
    "--studio-bg": "#F0F4F9",
    "--studio-surface": "#FFFFFF",
    "--studio-surface-subtle": "#EBF1F8",
    "--studio-surface-hover": "#E2ECF8",
    "--studio-border": "#D4DFEC",
    "--studio-border-strong": "#7E93AD",
    "--studio-ink": "#14263C",
    "--studio-text": "#253751",
    "--studio-muted": "#53667D",
    "--studio-accent": "#12518C",
    "--studio-accent-soft": "#E3EFFB",
    "--studio-ok": "#146141",
    "--studio-ok-soft": "#E4F4EB",
    "--studio-warn": "#805310",
    "--studio-warn-soft": "#FFF3D7",
    "--studio-err": "#A72F45",
    "--studio-err-soft": "#FBEAEC",
    "--studio-neutral-soft": "#E8EFF6",
    "--studio-signal": "#123B67",
    "--studio-signal-end": "#0E2D4D",
    "--studio-signal-text": "#F5FAFF",
    "--studio-signal-muted": "#C1D5EC",
    "--studio-signal-normal": "#A0EABC",
    "--studio-signal-error": "#FFB9C4",
    "--studio-shadow-sm": "0 8px 28px rgba(16, 39, 67, 0.08)",
    "--studio-shadow-md": "0 18px 48px rgba(16, 39, 67, 0.15)",
  },
  dark: {
    ...secondaryInkVariants,
    "--mantine-color-body": "#0F1927",
    "--mantine-color-text": "#D8E5F3",
    "--mantine-color-bright": "#EDF5FF",
    "--mantine-color-dimmed": "#ACBDD1",
    "--mantine-color-default": "#19283A",
    "--mantine-color-default-hover": "#23364D",
    "--mantine-color-default-color": "#DFEBF8",
    "--mantine-color-default-border": "#39506C",
    "--mantine-color-placeholder": "#A4B6CB",
    "--mantine-color-disabled": "#213146",
    "--mantine-color-disabled-color": "#8CA0B9",
    "--mantine-color-disabled-border": "#2C4058",
    "--mantine-color-error": "#FF9FAB",
    "--mantine-color-success": "#88DEB0",
    "--studio-bg": "#0F1927",
    "--studio-surface": "#162336",
    "--studio-surface-subtle": "#1D2D42",
    "--studio-surface-hover": "#263B54",
    "--studio-border": "#304258",
    "--studio-border-strong": "#5B7290",
    "--studio-ink": "#EDF5FF",
    "--studio-text": "#D8E5F3",
    "--studio-muted": "#ACBDD1",
    "--studio-accent": "#A7D0FA",
    "--studio-accent-soft": "#203D5C",
    "--studio-ok": "#88DEB0",
    "--studio-ok-soft": "#203B36",
    "--studio-warn": "#F6CE83",
    "--studio-warn-soft": "#413421",
    "--studio-err": "#FFABB5",
    "--studio-err-soft": "#432C3A",
    "--studio-neutral-soft": "#23354B",
    "--studio-signal": "#183F68",
    "--studio-signal-end": "#152E4C",
    "--studio-signal-text": "#F0F7FF",
    "--studio-signal-muted": "#C2D8EF",
    "--studio-signal-normal": "#A0EABC",
    "--studio-signal-error": "#FFB9C4",
    "--studio-shadow-sm": "0 8px 28px rgba(0, 0, 0, 0.28)",
    "--studio-shadow-md": "0 18px 48px rgba(0, 0, 0, 0.38)",
  },
});
