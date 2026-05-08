'use client'

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { DashboardLayout } from '@/components/dashboard-layout';
import { TrendingUp, Zap, MapPin, DollarSign } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';

interface StatCard {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}

interface Transporter {
  id: string;
  name: string;
  phone: string;
  vehicle: string;
  rating: number;
  available?: boolean;
  distance?: number;
}

interface Request {
  id: string;
  type: string;
  origin: string;
  destination: string;
  status: string;
  scheduledAt: string;
  price?: number;
}

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const [stats, setStats] = useState<StatCard[]>([]);
  const [nearestTransporters, setNearestTransporters] = useState<Transporter[]>([]);
  const [recentRequests, setRecentRequests] = useState<Request[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const isAdmin = user?.role === 'ADMIN';
        
        // Fetch requests (will be all if admin, specific if client)
        const requestsResponse = await api.get('/requests/my');
        const myRequests = requestsResponse.data;

        // Calculate stats
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();

        const requestsThisMonth = myRequests.filter((r: any) => {
          const date = new Date(r.createdAt);
          return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
        }).length;

        const activeRequests = myRequests.filter((r: any) => r.status === 'IN_TRANSIT').length;

        const totalValue = myRequests
          .filter((r: any) => r.price)
          .reduce((acc: number, r: any) => acc + (r.price || 0), 0);

        // Get nearest transporters
        const transportersResponse = await api.get('/transporters/nearest?lat=48.8566&lng=2.3522&radius=15');
        const nearestList = transportersResponse.data as Transporter[];
        const transporters = nearestList.slice(0, 3);
        const activeTransporterCount = nearestList.filter((t) => t.available !== false).length;

        // Set state
        setStats([
          {
            label: isAdmin ? 'Total demandes' : 'Mes demandes ce mois',
            value: requestsThisMonth.toString(),
            icon: <TrendingUp className="w-8 h-8" />,
            color: 'text-blue-500',
          },
          {
            label: 'En cours',
            value: activeRequests.toString(),
            icon: <Zap className="w-8 h-8" />,
            color: 'text-orange-500',
          },
          {
            label: 'Transporteurs actifs',
            value: String(activeTransporterCount),
            icon: <MapPin className="w-8 h-8" />,
            color: 'text-green-500',
          },
          {
            label: isAdmin ? 'Chiffre d\'affaires' : 'Total dépensé',
            value: `${totalValue.toFixed(2)}€`,
            icon: <DollarSign className="w-8 h-8" />,
            color: 'text-accent',
          },
        ]);

        setNearestTransporters(transporters);
        setRecentRequests(myRequests.slice(0, 10));
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (user) fetchData();
  }, [user]);

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'badge-warning';
      case 'CONFIRMED':
        return 'badge-info';
      case 'IN_TRANSIT':
        return 'bg-orange-100 text-orange-800';
      case 'DELIVERED':
        return 'badge-success';
      case 'CANCELLED':
        return 'badge-danger';
      default:
        return 'badge-info';
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      PENDING: 'En attente',
      CONFIRMED: 'Confirmée',
      IN_TRANSIT: 'En cours',
      DELIVERED: 'Livrée',
      CANCELLED: 'Annulée',
    };
    return labels[status] || status;
  };

  if (isLoading) {
    return (
      <DashboardLayout title="Tableau de bord">
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Tableau de bord">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, index) => (
          <div key={index} className="card flex items-start justify-between">
            <div>
              <p className="text-secondary text-sm mb-2">{stat.label}</p>
              <p className="text-3xl font-bold text-primary">{stat.value}</p>
            </div>
            <div className={`${stat.color} opacity-20`}>{stat.icon}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map Section */}
        <div className="lg:col-span-2">
          <div className="card h-96 bg-gray-100 flex items-center justify-center rounded-xl border-2 border-dashed border-gray-300">
            <div className="text-center">
              <MapPin className="w-12 h-12 text-secondary mx-auto mb-3 opacity-50" />
              <p className="text-secondary font-medium">Carte interactive</p>
              <p className="text-sm text-secondary opacity-75 mt-1">
                Affichage des transporteurs disponibles
              </p>
            </div>
          </div>
        </div>

        {/* Nearest Transporters */}
        <div className="card">
          <h2 className="font-bold font-display text-primary mb-4">Transporteurs proches</h2>
          <div className="space-y-3">
            {nearestTransporters.map((transporter) => (
              <div
                key={transporter.id}
                className="p-3 border border-gray-200 rounded-lg hover:border-accent transition-colors"
              >
                <p className="font-semibold text-sm text-primary">{transporter.name}</p>
                <p className="text-xs text-secondary mb-2">{transporter.vehicle}</p>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-secondary">⭐ {transporter.rating}/5</p>
                  {transporter.distance && (
                    <p className="text-xs text-accent font-medium">{transporter.distance} km</p>
                  )}
                </div>
                <a
                  href={`tel:${transporter.phone}`}
                  className="w-full btn-secondary text-sm py-2 inline-flex items-center justify-center cursor-pointer"
                >
                  Contacter
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Requests */}
      <div className="mt-6 card">
        <h2 className="font-bold font-display text-primary mb-4">Dernières demandes</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left p-3 text-sm font-semibold text-secondary">Type</th>
                <th className="text-left p-3 text-sm font-semibold text-secondary">Destination</th>
                <th className="text-left p-3 text-sm font-semibold text-secondary">Date</th>
                <th className="text-left p-3 text-sm font-semibold text-secondary">Statut</th>
              </tr>
            </thead>
            <tbody>
              {recentRequests.map((request) => (
                <tr key={request.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="p-3 text-sm font-medium text-primary">{request.type}</td>
                  <td className="p-3 text-sm text-secondary truncate">{request.destination}</td>
                  <td className="p-3 text-sm text-secondary">
                    {new Date(request.scheduledAt).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="p-3">
                    <span className={`badge ${getStatusBadgeColor(request.status)}`}>
                      {getStatusLabel(request.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
