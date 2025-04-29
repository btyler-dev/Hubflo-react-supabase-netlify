import React from "react";
import MainLayout from "@/components/layout/MainLayout";
import { SuperAdminLayout } from "@/components/super-admin/SuperAdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Server } from "lucide-react";

const SystemSettingsPage = () => {
    return (
        <MainLayout>
            <SuperAdminLayout
                title="System Settings"
                description="Configure system-wide settings and parameters"
            >
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                                <Server className="h-6 w-6 text-primary" />
                            </div>
                            <div>
                                <CardTitle>System Settings</CardTitle>
                                <CardDescription>Configure core system parameters</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-center py-8 text-muted-foreground">
                            System settings functionality coming soon.
                        </p>
                    </CardContent>
                </Card>
            </SuperAdminLayout>
        </MainLayout>
    );
};

export default SystemSettingsPage; 