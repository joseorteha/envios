/** @type {import("tailwindcss").Config} */
module.exports = {
  "content": [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  "theme": {
    "extend": {
      "colors": {
        "primary": {
          "50": "var(--color-primary-50)",
          "100": "var(--color-primary-100)",
          "300": "var(--color-primary-300)",
          "500": "var(--color-primary-500)",
          "600": "var(--color-primary-600)",
          "700": "var(--color-primary-700)",
          "950": "var(--color-primary-950)"
        },
        "secondary": {
          "50": "var(--color-secondary-50)",
          "100": "var(--color-secondary-100)",
          "300": "var(--color-secondary-300)",
          "500": "var(--color-secondary-500)",
          "700": "var(--color-secondary-700)"
        },
        "neutral": {
          "50": "var(--color-neutral-50)",
          "100": "var(--color-neutral-100)",
          "200": "var(--color-neutral-200)",
          "300": "var(--color-neutral-300)",
          "400": "var(--color-neutral-400)",
          "500": "var(--color-neutral-500)",
          "600": "var(--color-neutral-600)",
          "700": "var(--color-neutral-700)",
          "800": "var(--color-neutral-800)",
          "900": "var(--color-neutral-900)",
          "950": "var(--color-neutral-950)"
        },
        "success": {
          "50": "var(--color-success-50)",
          "300": "var(--color-success-300)",
          "500": "var(--color-success-500)"
        },
        "warning": {
          "50": "var(--color-warning-50)",
          "300": "var(--color-warning-300)",
          "500": "var(--color-warning-500)"
        },
        "danger": {
          "50": "var(--color-danger-50)",
          "300": "var(--color-danger-300)",
          "500": "var(--color-danger-500)"
        },
        "info": {
          "50": "var(--color-info-50)",
          "300": "var(--color-info-300)",
          "500": "var(--color-info-500)"
        },
        "pending": {
          "50": "var(--color-pending-50)",
          "500": "var(--color-pending-500)"
        },
        "transit": {
          "50": "var(--color-transit-50)",
          "500": "var(--color-transit-500)"
        },
        "surface": "var(--color-surface)",
        "ink": "var(--color-ink)",
        "control": "var(--color-control)",
        "focus": "var(--color-focus)",
        "brand": {
          "paper": "var(--color-brand-paper)",
          "ink": "var(--color-brand-ink)",
          "iris": "var(--color-brand-iris)",
          "tape": "var(--color-brand-tape)",
          "tape-deep": "var(--color-brand-tape-deep)",
          "canvas": "var(--color-brand-canvas)"
        }
      },
      "fontFamily": {
        "sans": [
          "var(--font-sans)"
        ]
      },
      "fontSize": {
        "body": [
          "var(--text-body)",
          {
            "lineHeight": "var(--text-body--line-height)"
          }
        ],
        "label": [
          "var(--text-label)",
          {
            "lineHeight": "var(--text-label--line-height)"
          }
        ],
        "page": [
          "var(--text-page)",
          {
            "lineHeight": "var(--text-page--line-height)"
          }
        ],
        "page-wide": [
          "var(--text-page-wide)",
          {
            "lineHeight": "var(--text-page-wide--line-height)"
          }
        ],
        "display": [
          "var(--text-display)",
          {
            "lineHeight": "var(--text-display--line-height)"
          }
        ],
        "display-wide": [
          "var(--text-display-wide)",
          {
            "lineHeight": "var(--text-display-wide--line-height)"
          }
        ]
      },
      "borderRadius": {
        "control": "var(--radius-control)",
        "card": "var(--radius-card)",
        "panel": "var(--radius-panel)"
      },
      "boxShadow": {
        "card": "var(--shadow-card)",
        "floating": "var(--shadow-floating)"
      }
    }
  }
};
