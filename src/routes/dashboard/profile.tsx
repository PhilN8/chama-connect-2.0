import { createFileRoute } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { AlertCircle, Clock, Loader2, Mail, Shield, User } from 'lucide-react'

import { ChangePasswordForm } from '#/components/profile/change-password-form'
import { ProfileInfoForm } from '#/components/profile/profile-info-form'
import { getErrorMessage } from '#/lib/errors'
import { formatDate } from '#/lib/format'
import { GLOBAL_ROLE_LABELS } from '#/lib/profile-api'
import type { Profile } from '#/lib/profile-api'
import { useProfileQuery } from '#/lib/profile-queries'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export const Route = createFileRoute('/dashboard/profile')({
  head: () => ({
    meta: [
      { title: 'Profile | ChamaConnect Dashboard' },
      {
        name: 'description',
        content: 'Manage your account details and security.',
      },
    ],
  }),
  component: ProfilePage,
})

const detailRowClass =
  'flex items-start gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800'

function ProfilePage() {
  const profileQuery = useProfileQuery()

  return (
    <div className="w-full px-2 py-8 sm:px-4 sm:py-12">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Profile Settings
        </h1>
        <p className="mt-2 text-base text-zinc-600 dark:text-zinc-400">
          Manage your account details and security.
        </p>
      </motion.div>

      {profileQuery.isPending && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white p-8 text-sm font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-zinc-900 dark:text-emerald-200"
        >
          <Loader2 className="size-4 animate-spin" />
          Loading profile...
        </div>
      )}

      {profileQuery.isError && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>
              {getErrorMessage(
                profileQuery.error,
                'Could not load your profile',
              )}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void profileQuery.refetch()}
            className="h-auto rounded-lg px-4 py-2"
          >
            Retry
          </Button>
        </div>
      )}

      {profileQuery.data && <ProfileTabs profile={profileQuery.data} />}
    </div>
  )
}

function ProfileTabs({ profile }: { profile: Profile }) {
  return (
    <Tabs defaultValue="info" className="w-full">
      <TabsList className="mb-6 grid h-auto w-full grid-cols-2 p-1">
        <TabsTrigger value="info" className="h-auto py-2">
          Info
        </TabsTrigger>
        <TabsTrigger value="security" className="h-auto py-2">
          Security
        </TabsTrigger>
      </TabsList>

      <TabsContent value="info" className="mt-0">
        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Account Details</CardTitle>
              <CardDescription>
                Read-only information about your account.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-800/50 dark:bg-emerald-950/20">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                  <User className="size-6" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{profile.name}</p>
                  <p className="truncate text-xs text-emerald-900/70 dark:text-emerald-200/70">
                    {profile.email}
                  </p>
                </div>
              </div>

              <dl className="space-y-3">
                <div className={detailRowClass}>
                  <Mail className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div className="min-w-0">
                    <dt className="text-xs font-medium text-zinc-500 uppercase dark:text-zinc-400">
                      Email
                    </dt>
                    <dd className="mt-0.5 font-medium break-all">
                      {profile.email}
                    </dd>
                    <dd
                      className={
                        profile.emailVerified
                          ? 'mt-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400'
                          : 'mt-0.5 text-xs font-medium text-amber-600 dark:text-amber-400'
                      }
                    >
                      {profile.emailVerified ? 'Verified' : 'Unverified'}
                    </dd>
                  </div>
                </div>

                <div className={detailRowClass}>
                  <Shield className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div className="min-w-0">
                    <dt className="text-xs font-medium text-zinc-500 uppercase dark:text-zinc-400">
                      Global Role
                    </dt>
                    <dd className="mt-0.5 font-medium">
                      {GLOBAL_ROLE_LABELS[profile.globalRole]}
                    </dd>
                  </div>
                </div>

                <div className={detailRowClass}>
                  <Clock className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div className="min-w-0">
                    <dt className="text-xs font-medium text-zinc-500 uppercase dark:text-zinc-400">
                      Member Since
                    </dt>
                    <dd className="mt-0.5 font-medium">
                      <time dateTime={profile.createdAt.toISOString()}>
                        {formatDate(profile.createdAt)}
                      </time>
                    </dd>
                  </div>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>
                Update your display name and phone number.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProfileInfoForm profile={profile} />
            </CardContent>
          </Card>
        </div>
      </TabsContent>

      <TabsContent value="security" className="mt-0">
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>
              Update your password to keep your account secure. Changing your
              password signs out your other active sessions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm />
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  )
}
