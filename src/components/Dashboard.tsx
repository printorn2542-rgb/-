import { useState, useEffect } from 'react';
import { collection, query, getDocs, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DoorOpen, Users, FileText, TrendingUp } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';

export function Dashboard() {
  const [stats, setStats] = useState({
    totalRooms: 0,
    occupiedRooms: 0,
    totalTenants: 0,
    pendingBills: 0,
    revenueThisMonth: 0
  });

  useEffect(() => {
    async function fetchStats() {
      try {
        const roomsSnap = await getDocs(collection(db, 'rooms'));
        const tenantsSnap = await getDocs(query(collection(db, 'tenants'), where('status', '==', 'Active')));
        const billsSnap = await getDocs(query(collection(db, 'bills'), where('status', '==', 'Unpaid')));
        
        const rooms = roomsSnap.docs.map(d => d.data());
        const totalRooms = rooms.length;
        const occupiedRooms = rooms.filter(r => r.status === 'Occupied').length;
        const totalTenants = tenantsSnap.size;
        const pendingBills = billsSnap.size;

        // Simplified revenue calculation for current month
        const now = new Date();
        const currentMonthBills = await getDocs(query(
          collection(db, 'bills'), 
          where('month', '==', now.getMonth() + 1),
          where('year', '==', now.getFullYear()),
          where('status', '==', 'Paid')
        ));
        const revenue = currentMonthBills.docs.reduce((acc, doc) => acc + (doc.data().totalAmount || 0), 0);

        setStats({
          totalRooms,
          occupiedRooms,
          totalTenants,
          pendingBills,
          revenueThisMonth: revenue
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'stats');
      }
    }
    fetchStats();
  }, []);

  const cards = [
    { title: 'Total Rooms', value: stats.totalRooms, icon: DoorOpen, color: 'text-blue-600' },
    { title: 'Occupancy', value: `${stats.occupiedRooms}/${stats.totalRooms}`, icon: Users, color: 'text-green-600' },
    { title: 'Active Tenants', value: stats.totalTenants, icon: Users, color: 'text-orange-600' },
    { title: 'Pending Bills', value: stats.pendingBills, icon: FileText, color: 'text-red-600' },
    { title: 'Revenue (Month)', value: `฿${stats.revenueThisMonth.toLocaleString()}`, icon: TrendingUp, color: 'text-indigo-600' },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.title} className="border-none shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 uppercase tracking-wider">{card.title}</CardTitle>
              <card.icon className={`h-4 w-4 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-full border-none shadow-sm p-6 bg-white outline outline-1 outline-[#5A5A40]/5">
           <h3 className="font-serif text-2xl mb-4">Welcome to Dormy</h3>
           <p className="text-gray-500 leading-relaxed max-w-2xl">
             Everything you need to manage your dormitory in one place. Start by adding your rooms, then assign tenants and manage monthly billing with ease.
           </p>
        </Card>
      </div>
    </div>
  );
}
