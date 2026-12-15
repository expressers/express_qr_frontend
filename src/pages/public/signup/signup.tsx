import { useWatch } from "react-hook-form";
import { Building2, UserRound } from "lucide-react";
import { GoogleMark } from "@/components/googleMark/googleMark";
import { Link } from "react-router-dom";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  Input,
  Button,
  Spinner,
} from "@/components";
import { AuthShell, FieldError, PasswordInput } from "@/components/authShell";

import { useLang, useSignUp, useSigninGoogle } from "@/hooks";
import { cn } from "@/lib/utils";

function SignUp() {
  const { form, onSubmit, isLoading } = useSignUp();
  const { translations } = useLang();
  const t = translations.pages.SignUp;
  const accountType = useWatch({ control: form.control, name: "accountType" });
  const { login } = useSigninGoogle(() =>
    form.getValues("accountType") === "BUSINESS"
      ? { accountType: "BUSINESS", companyName: form.getValues("companyName") }
      : { accountType: "PERSONAL" },
  );

  // Conta empresa com a Google: o nome da empresa tem de estar preenchido antes.
  async function googleSignup() {
    if (form.getValues("accountType") === "BUSINESS" && !(await form.trigger("companyName"))) return;
    login();
  }

  const types = [
    { value: "PERSONAL" as const, label: t.personal, hint: t.personalHint, icon: UserRound },
    { value: "BUSINESS" as const, label: t.business, hint: t.businessHint, icon: Building2 },
  ];

  return (
    <AuthShell>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          aria-busy={isLoading}
          className="space-y-5">
          <div className="space-y-1.5">
            <h1 className="text-balance text-[1.75rem] font-semibold leading-tight tracking-tight">
              {t.title}
            </h1>
            <p className="text-sm text-muted-foreground">{t.subtitle}</p>
          </div>

          {/* Tipo de conta: pessoal ou empresa (vários membros a partilhar os códigos QR). */}
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">{t.accountType}</legend>
            <div role="radiogroup" aria-label={t.accountType} className="grid grid-cols-2 gap-2">
              {types.map((type) => {
                const checked = accountType === type.value;
                return (
                  <button
                    key={type.value}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    onClick={() => form.setValue("accountType", type.value, { shouldValidate: false })}
                    className={cn(
                      "flex min-h-14 items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-[border-color,background-color,transform] duration-(--dur-fast) ease-(--ease-out) active:scale-[.98]",
                      checked ? "border-foreground bg-accent" : "border-input hover:border-foreground/40",
                    )}>
                    <type.icon className="size-5 shrink-0" aria-hidden />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{type.label}</span>
                      <span className="block truncate text-xs text-muted-foreground">{type.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {accountType === "BUSINESS" && (
            <FormField
              control={form.control}
              name="companyName"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm">{t.companyName}</FormLabel>
                  <FormControl>
                    <Input placeholder={t.companyPlaceholder} type="text" autoComplete="organization" {...field} />
                  </FormControl>
                  <FieldError />
                </FormItem>
              )}
            />
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm">{t.firstName}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t.firstNamePlaceholder}
                      type="text"
                      autoComplete="given-name"
                      {...field}
                    />
                  </FormControl>
                  <FieldError />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm">{t.lastName}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t.lastNamePlaceholder}
                      type="text"
                      autoComplete="family-name"
                      {...field}
                    />
                  </FormControl>
                  <FieldError />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className="gap-2">
                <FormLabel className="text-sm">{t.email}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t.emailPlaceholder}
                    type="email"
                    autoComplete="email"
                    {...field}
                  />
                </FormControl>
                <FieldError />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem className="gap-2">
                <FormLabel className="text-sm">{t.password}</FormLabel>
                <FormControl>
                  <PasswordInput
                    placeholder={t.passwordPlaceholder}
                    autoComplete="new-password"
                    {...field}
                  />
                </FormControl>
                <FieldError />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confpassword"
            render={({ field }) => (
              <FormItem className="gap-2">
                <FormLabel className="text-sm">{t.confirmPassword}</FormLabel>
                <FormControl>
                  <PasswordInput
                    placeholder={t.confirmPasswordPlaceholder}
                    autoComplete="new-password"
                    {...field}
                  />
                </FormControl>
                <FieldError />
              </FormItem>
            )}
          />

          <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
            {isLoading && <Spinner />}
            {t.button}
          </Button>

          <div className="flex items-center gap-4">
            <span aria-hidden className="h-px flex-1 bg-border" />
            <span className="text-sm text-muted-foreground">{t.orContinue}</span>
            <span aria-hidden className="h-px flex-1 bg-border" />
          </div>

          <Button
            type="button"
            size="lg"
            variant="outline"
            className="w-full"
            onClick={googleSignup}>
            <GoogleMark aria-hidden="true" className="size-4" />
            {t.continueGoogle}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            {t.haveAccount}{" "}
            <Link
              to="/auth/signin"
              className="font-semibold text-foreground underline underline-offset-4">
              {t.signinHere}
            </Link>
          </p>
        </form>
      </Form>
    </AuthShell>
  );
}

export { SignUp };
