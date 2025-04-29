import React from "react";
import MainLayout from "@/components/layout/MainLayout";
import { SuperAdminLayout } from "@/components/super-admin/SuperAdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Database } from "lucide-react";

const OrganizationsPage = () => {
    return (
        <MainLayout>
            <SuperAdminLayout
                title="Organizations"
                description="Manage organizations in the system"
            >
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                                <Database className="h-6 w-6 text-primary" />
                            </div>
                            <div>
                                <CardTitle>Organizations</CardTitle>
                                <CardDescription>View and manage all organizations</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-center py-8 text-muted-foreground">
                            Organization management functionality coming soon.
                        </p>
                    </CardContent>
                </Card>
            </SuperAdminLayout>
        </MainLayout>
    );
};

export default OrganizationsPage; 