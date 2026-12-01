"use client";

import React, { useEffect, useState } from "react";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { NotificationItem } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<NotificationItem[]>("/dashboard/notifications");
      setItems(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, []);

  const markAllRead = async () => {
    await apiRequest("/dashboard/notifications/read-all", { method: "POST" });
    setItems((prev) => prev.map((item) => ({ ...item, is_read: true })));
  };

  const markRead = async (id: string) => {
    await apiRequest(`/dashboard/notifications/${id}/read`, { method: "POST" });
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, is_read: true } : item)));
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted mt-1">Stay up to date with workspace events and mentions.</p>
        </div>
        <Button variant="outline" size="sm" onClick={markAllRead} disabled={items.every((i) => i.is_read)}>
          <CheckCheck className="h-4 w-4" />
          <span>Mark all read</span>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <span>Inbox</span>
          </CardTitle>
          <CardDescription>Real notifications stored in your PostgreSQL database.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>Loading notifications...</span>
            </div>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">You are all caught up.</p>
          ) : (
            <div className="divide-y divide-border">
              {items.map((item) => (
                <div key={item.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{item.title}</span>
                      <Badge variant={item.is_read ? "default" : "primary"}>
                        {item.is_read ? "Read" : "Unread"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted">{item.message}</p>
                    <p className="text-[11px] text-muted">{new Date(item.created_at).toLocaleString()}</p>
                  </div>
                  {!item.is_read && (
                    <Button size="sm" variant="ghost" onClick={() => markRead(item.id)}>
                      Mark read
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
