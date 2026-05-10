import { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit2, Trash2, Phone, Calendar } from 'lucide-react';
import { Tenant, Room } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';

export function TenantList() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [formData, setFormData] = useState<Partial<Tenant>>({
    name: '',
    phone: '',
    roomId: '',
    joinDate: new Date().toISOString().split('T')[0],
    status: 'Active'
  });

  useEffect(() => {
    const unsubTenants = onSnapshot(collection(db, 'tenants'), 
      (snap) => {
        const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tenant));
        setTenants(data);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'tenants')
    );

    const unsubRooms = onSnapshot(collection(db, 'rooms'), 
      (snap) => {
        const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));
        setRooms(data);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'rooms')
    );

    return () => { unsubTenants(); unsubRooms(); };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTenant) {
        // If room changed, update old room and new room status
        if (editingTenant.roomId !== formData.roomId) {
            if (editingTenant.roomId) {
              await updateDoc(doc(db, 'rooms', editingTenant.roomId), { status: 'Available' });
            }
            if (formData.roomId) {
              await updateDoc(doc(db, 'rooms', formData.roomId), { status: 'Occupied' });
            }
        }
        await updateDoc(doc(db, 'tenants', editingTenant.id), formData);
      } else {
        const docRef = await addDoc(collection(db, 'tenants'), formData);
        if (formData.roomId) {
          await updateDoc(doc(db, 'rooms', formData.roomId), { status: 'Occupied' });
        }
      }
      setIsAddOpen(false);
      setEditingTenant(null);
      setFormData({ name: '', phone: '', roomId: '', joinDate: new Date().toISOString().split('T')[0], status: 'Active' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'tenants');
    }
  };

  const handleCheckout = async (tenant: Tenant) => {
    if (!confirm(`Are you sure you want to check out ${tenant.name}?`)) return;
    try {
      await updateDoc(doc(db, 'tenants', tenant.id), { status: 'Inactive' });
      if (tenant.roomId) {
        await updateDoc(doc(db, 'rooms', tenant.roomId), { status: 'Available' });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'tenants');
    }
  };

  const getRoomName = (roomId: string) => {
    return rooms.find(r => r.id === roomId)?.roomNumber || 'Unknown';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <h3 className="font-serif text-2xl font-medium">Tenant Management</h3>
          <p className="text-sm text-gray-500 italic">Manage your residents and room assignments</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) { setEditingTenant(null); setFormData({ name: '', phone: '', roomId: '', joinDate: new Date().toISOString().split('T')[0], status: 'Active' }); }
        }}>
          <DialogTrigger asChild>
            <Button className="bg-[#5A5A40] rounded-full hover:bg-[#4a4a34]">
              <Plus className="mr-2 h-4 w-4" /> Add Tenant
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md bg-[#F5F5F0]">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">{editingTenant ? 'Edit Tenant' : 'New Tenant'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Name</label>
                <Input 
                  required 
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="bg-white border-[#5A5A40]/10"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Phone Number</label>
                <Input 
                  required 
                  value={formData.phone} 
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                  className="bg-white border-[#5A5A40]/10"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Assign Room</label>
                <Select value={formData.roomId} onValueChange={v => setFormData({...formData, roomId: v})}>
                  <SelectTrigger className="bg-white border-[#5A5A40]/10">
                    <SelectValue placeholder="Select a room" />
                  </SelectTrigger>
                  <SelectContent>
                    {rooms.filter(r => r.status === 'Available' || r.id === editingTenant?.roomId).map(r => (
                      <SelectItem key={r.id} value={r.id}>
                        Room {r.roomNumber} ({r.type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Join Date</label>
                <Input 
                  type="date"
                  required 
                  value={formData.joinDate} 
                  onChange={e => setFormData({...formData, joinDate: e.target.value})}
                  className="bg-white border-[#5A5A40]/10"
                />
              </div>
              <Button type="submit" className="w-full bg-[#5A5A40] hover:bg-[#4a4a34] mt-2">
                {editingTenant ? 'Update Tenant' : 'Register Tenant'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white rounded-xl shadow-sm border-none overflow-hidden">
        <Table>
          <TableHeader className="bg-gray-50">
            <TableRow>
              <TableHead className="font-serif italic">Name</TableHead>
              <TableHead className="font-serif italic">Room</TableHead>
              <TableHead className="font-serif italic">Contact</TableHead>
              <TableHead className="font-serif italic">Joined</TableHead>
              <TableHead className="font-serif italic text-center">Status</TableHead>
              <TableHead className="text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tenants.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-gray-400 font-serif italic">
                  No tenants registered yet.
                </TableCell>
              </TableRow>
            ) : (
              tenants.map((tenant) => (
                <TableRow key={tenant.id} className="hover:bg-gray-50/50 transition-colors">
                  <TableCell className="font-medium">{tenant.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-gray-50">
                      Room {getRoomName(tenant.roomId || '')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Phone className="h-3 w-3" />
                      {tenant.phone}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar className="h-3 w-3" />
                      {tenant.joinDate}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className={tenant.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}>
                      {tenant.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => { setEditingTenant(tenant); setFormData(tenant); setIsAddOpen(true); }}
                      className="text-gray-400 hover:text-blue-600 hover:bg-blue-50"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    {tenant.status === 'Active' && (
                       <Button 
                       variant="ghost" 
                       size="sm" 
                       onClick={() => handleCheckout(tenant)}
                       className="text-red-600 hover:bg-red-50"
                     >
                       Check Out
                     </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
