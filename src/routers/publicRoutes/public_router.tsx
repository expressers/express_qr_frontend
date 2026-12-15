import React, { lazy, Suspense } from "react";
import {
  SignIn,
  SignUp,
  ForgotPassword,
  ResetPassword,
  Verifyaccount,
  VerifyEmail,
  ConfirmEmail,
  Subscriber,
  About,
  Construction,
  Redirect,
  Invite,
  FormFill,
  Privacy,
  Terms,
} from "@/pages";
import { Route } from "react-router-dom";
import { AppLayoutPublic } from "@/Layout";
import { LazyBoundary } from "@/components";

const Home = lazy(() => import("@/pages/public/home/home").then(m => ({ default: m.Home })));

function Loading() {
  return <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>A carregar…</div>;
}

function PublicRouter() {
  return (
    <React.Fragment>
      <Route element={<AppLayoutPublic />}>
        <Route path="/" element={<LazyBoundary><Suspense fallback={<Loading />}><Home /></Suspense></LazyBoundary>} />
        <Route path="/auth/signin" element={<SignIn />} />
        <Route path="/auth/signup" element={<SignUp />} />
        <Route path="/auth/forgotpassword" element={<ForgotPassword />} />
        {/* O link do email aponta para /reset-password?token=...; o caminho antigo fica como alias. */}
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/auth/resetPassword" element={<ResetPassword />} />
        <Route path="/subscriber" element={<Subscriber />} />
        <Route path="/about" element={<About />} />
        <Route path="/privacidade" element={<Privacy />} />
        <Route path="/termos" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
      </Route>
      <Route path="/auth/verify-account" element={<Verifyaccount />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/confirm-email" element={<ConfirmEmail />} />
      <Route path="/r/:slug" element={<Redirect />} />
      <Route path="/invite/:token" element={<Invite />} />
      <Route path="/f/:slug" element={<FormFill />} />
      <Route path="/construction" element={<Construction/>} />
    </React.Fragment>
  );
}

export { PublicRouter };
