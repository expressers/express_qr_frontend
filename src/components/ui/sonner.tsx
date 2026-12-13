import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { useTheme } from "@/hooks/use_theme"
import { Toaster as Sonner, type ToasterProps } from "sonner"

// Toasts neutros; a cor marca a gravidade: erro vermelho, aviso âmbar, ícone verde no sucesso.
// `richColors` is forced off here so call sites that still pass it stay neutral.
// Rendered once at the app root (App.tsx); follows the app's ThemeProvider.
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="bottom-center"
      duration={3500}
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast: "!shadow-pop",
          error: "!border-destructive !text-destructive",
          warning: "!border-warning !text-warning",
          success: "[&_[data-icon]]:!text-success",
        },
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      {...props}
      richColors={false}
    />
  )
}

export { Toaster }
