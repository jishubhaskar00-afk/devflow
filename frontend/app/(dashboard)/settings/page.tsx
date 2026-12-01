"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Lock, Shield, User } from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface MemberItem {
  user_id: string;
  email: string;
  username: string;
  full_name: string;
  role: string;
  joined_at: string;
}

export default function SettingsPage() {
  const { user, activeWorkspace, refreshSessionUser } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [jobTitle, setJobTitle] = useState(user?.job_title || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [passwordErr, setPasswordErr] = useState<string | null>(null);

  const [members, setMembers] = useState<MemberItem[]>([]);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || "");
      setJobTitle(user.job_title || "");
      setBio(user.bio || "");
    }
  }, [user]);

  useEffect(() => {
    if (!activeWorkspace?.id) return;
    apiRequest<MemberItem[]>("/workspaces/current/members")
      .then(setMembers)
      .catch(() => setMembers([]));
  }, [activeWorkspace?.id]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    setProfileErr(null);
    try {
      await apiRequest("/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          full_name: fullName.trim(),
          job_title: jobTitle.trim(),
          bio: bio.trim(),
        }),
      });
      await refreshSessionUser();
      setProfileMsg("Profile updated successfully.");
    } catch (err) {
      setProfileErr(err instanceof ApiError ? err.message : "Failed to update profile.");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSaving(true);
    setPasswordMsg(null);
    setPasswordErr(null);
    try {
      const res = await apiRequest<{ message: string }>("/users/me/password", {
        method: "POST",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      setPasswordMsg(res.message);
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setPasswordErr(err instanceof ApiError ? err.message : "Failed to update password.");
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Account &amp; Workspace Settings</h1>
        <p className="text-sm text-muted mt-1">Manage your profile, password security, and workspace access.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-4 w-4 text-primary" />
            <span>Profile Details</span>
          </CardTitle>
          <CardDescription>Update how teammates see your identity across DevFlow.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            {profileMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
                <CheckCircle2 className="h-4 w-4" />
                <span>{profileMsg}</span>
              </div>
            )}
            {profileErr && (
              <div className="flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-3 py-2 text-xs text-error">
                <AlertCircle className="h-4 w-4" />
                <span>{profileErr}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="profile-name" className="text-xs font-medium">Full name</label>
                <Input
                  id="profile-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="profile-title" className="text-xs font-medium">Job title</label>
                <Input
                  id="profile-title"
                  placeholder="Senior Software Engineer"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-bio" className="text-xs font-medium">Bio</label>
              <textarea
                id="profile-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              />
            </div>

            <Button type="submit" loading={profileSaving}>
              Save Profile
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary" />
            <span>Change Password</span>
          </CardTitle>
          <CardDescription>Ensure your account uses a strong, unique password.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            {passwordMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
                <CheckCircle2 className="h-4 w-4" />
                <span>{passwordMsg}</span>
              </div>
            )}
            {passwordErr && (
              <div className="flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-3 py-2 text-xs text-error">
                <AlertCircle className="h-4 w-4" />
                <span>{passwordErr}</span>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="cur-pass" className="text-xs font-medium">Current password</label>
                <Input
                  id="cur-pass"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="new-pass" className="text-xs font-medium">New password</label>
                <Input
                  id="new-pass"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
            </div>
            <Button type="submit" variant="outline" loading={passwordSaving}>
              Update Password
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <span>Workspace Members ({activeWorkspace?.name})</span>
          </CardTitle>
          <CardDescription>Role-based access control members in the active workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border">
            {members.map((m) => (
              <div key={m.user_id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold">{m.full_name}</p>
                  <p className="text-muted">@{m.username} · {m.email}</p>
                </div>
                <Badge variant="primary" className="capitalize">{m.role}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
