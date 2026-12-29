"use client";

import React, { useState, useEffect } from "react";
import { Building2, BookOpen, CreditCard, Mail, ShieldCheck, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";

interface SettingsPayload {
  general: {
    academyName: string;
    contactEmail: string;
    timezone: string;
    currency: string;
  };
  academy: {
    defaultBatchCapacity: number;
    defaultClassDurationMinutes: number;
    requirePaymentVerificationBeforeAccess: boolean;
  };
  payments: {
    gateway: string;
    environment: string;
    apiVersion: string;
    cashfreeConfigured: boolean;
    webhookConfigured: boolean;
    supportedMethods: string[];
  };
  email: {
    provider: string;
    configured: boolean;
    senderAddress: string;
  };
  security: {
    adminEmail: string;
    authProvider: string;
    databaseStatus: string;
    databaseName: string;
  };
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin/settings");
        if (res.ok) {
          setSettings(await res.json());
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        title="System Settings"
        description="View platform configuration, integration health, and security status. Secrets are managed via environment variables."
      />

      {settings && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* General */}
          <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#09265D]">
              <Building2 className="w-4 h-4 text-[#2458CC]" />
              <h2>General</h2>
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Academy Name</dt>
                <dd className="font-semibold text-[#09265D]">{settings.general.academyName}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Contact Email</dt>
                <dd className="font-semibold text-[#09265D]">{settings.general.contactEmail}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Default Timezone</dt>
                <dd className="font-semibold text-[#09265D]">{settings.general.timezone}</dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-slate-500">Currency</dt>
                <dd className="font-semibold text-[#09265D]">{settings.general.currency}</dd>
              </div>
            </dl>
          </section>

          {/* Academy Settings */}
          <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#09265D]">
              <BookOpen className="w-4 h-4 text-[#2458CC]" />
              <h2>Academy Defaults</h2>
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Default Batch Capacity</dt>
                <dd className="font-semibold text-[#09265D]">
                  {settings.academy.defaultBatchCapacity} students
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Default Class Duration</dt>
                <dd className="font-semibold text-[#09265D]">
                  {settings.academy.defaultClassDurationMinutes} mins
                </dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-slate-500">Enrolment Guard</dt>
                <dd className="font-semibold text-emerald-700">Payment Verification Required</dd>
              </div>
            </dl>
          </section>

          {/* Payment Settings */}
          <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#09265D]">
                <CreditCard className="w-4 h-4 text-[#2458CC]" />
                <h2>Payment Settings</h2>
              </div>
              <StatusBadge
                status={settings.payments.cashfreeConfigured ? "connected" : "pending"}
                label={
                  settings.payments.cashfreeConfigured
                    ? `Cashfree Ready (${settings.payments.environment})`
                    : "Keys Not Set"
                }
              />
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Primary Gateway</dt>
                <dd className="font-semibold text-[#09265D]">{settings.payments.gateway}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Environment</dt>
                <dd className="font-semibold text-[#09265D] capitalize">
                  {settings.payments.environment}
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">API Version</dt>
                <dd className="font-mono text-[11px] text-[#09265D]">
                  {settings.payments.apiVersion}
                </dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Webhook Verification</dt>
                <dd className="font-semibold text-[#09265D]">
                  {settings.payments.webhookConfigured ? "HMAC-SHA256 Active" : "Awaiting Credentials"}
                </dd>
              </div>
              <div className="py-1.5">
                <dt className="text-slate-500 mb-1">Supported Methods</dt>
                <dd className="text-slate-700 font-medium">
                  {settings.payments.supportedMethods.join(" • ")}
                </dd>
              </div>
            </dl>
          </section>

          {/* Email Settings */}
          <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#09265D]">
                <Mail className="w-4 h-4 text-[#2458CC]" />
                <h2>Email Settings</h2>
              </div>
              <StatusBadge
                status={settings.email.configured ? "connected" : "pending"}
                label={settings.email.configured ? "Operational" : "Not Configured"}
              />
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Active Provider</dt>
                <dd className="font-semibold text-[#09265D]">{settings.email.provider}</dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-slate-500">Sender Address</dt>
                <dd className="font-semibold text-[#09265D] truncate max-w-52">
                  {settings.email.senderAddress}
                </dd>
              </div>
            </dl>
          </section>

          {/* Security */}
          <section className="md:col-span-2 bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#09265D]">
                <ShieldCheck className="w-4 h-4 text-[#2458CC]" />
                <h2>Security & Database</h2>
              </div>
              <StatusBadge status={settings.security.databaseStatus} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
              <div className="p-3 rounded-lg bg-[#F5F6F8]">
                <p className="text-slate-500">Admin Account</p>
                <p className="font-bold text-[#09265D] mt-0.5 truncate">{settings.security.adminEmail}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F5F6F8]">
                <p className="text-slate-500">Authentication</p>
                <p className="font-bold text-[#09265D] mt-0.5">{settings.security.authProvider}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F5F6F8]">
                <p className="text-slate-500">MongoDB Database</p>
                <p className="font-bold text-[#09265D] mt-0.5">{settings.security.databaseName}</p>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
