import React from "react";
import { Line, Bar } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend } from 'chart.js';
import MainLayout from "@/components/layout/MainLayout";
import { SuperAdminLayout } from "@/components/super-admin/SuperAdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

// Register ChartJS components
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend
);

const DashboardPage = () => {
    // Sample data for line chart
    const lineChartData = {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [
            {
                label: 'User Growth',
                data: [65, 78, 90, 115, 130, 167],
                fill: false,
                borderColor: 'rgb(75, 192, 192)',
                tension: 0.1
            }
        ]
    };

    // Sample data for bar chart
    const barChartData = {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [
            {
                label: 'Active Agents',
                data: [12, 19, 18, 25, 31, 35],
                backgroundColor: 'rgba(153, 102, 255, 0.6)',
            }
        ]
    };

    // Chart options
    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top' as const,
            }
        }
    };

    return (
        <MainLayout>
            <SuperAdminLayout
                title="Dashboard"
                description="View system analytics and performance metrics"
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-lg">Users</CardTitle>
                            <CardDescription>Total registered users</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-4xl font-bold">167</p>
                            <p className="text-sm text-emerald-600 font-medium">+7% from last month</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-lg">Organizations</CardTitle>
                            <CardDescription>Active organizations</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-4xl font-bold">24</p>
                            <p className="text-sm text-emerald-600 font-medium">+2 new this month</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-lg">Agents</CardTitle>
                            <CardDescription>Total created agents</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-4xl font-bold">35</p>
                            <p className="text-sm text-emerald-600 font-medium">+15% growth</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-lg">Conversations</CardTitle>
                            <CardDescription>Total conversations</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-4xl font-bold">412</p>
                            <p className="text-sm text-emerald-600 font-medium">+23% increase</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>User Growth</CardTitle>
                            <CardDescription>Monthly new user registrations</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-80">
                                <Line data={lineChartData} options={chartOptions} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Agent Activity</CardTitle>
                            <CardDescription>Monthly active agents</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-80">
                                <Bar data={barChartData} options={chartOptions} />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </SuperAdminLayout>
        </MainLayout>
    );
};

export default DashboardPage; 