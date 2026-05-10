import { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit2, Trash2, Home } from 'lucide-react';
import { Room } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';

export function RoomList() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [formData, setFormData] = useState<Partial<Room>>({
    roomNumber: '',
    floor: '',
    type: 'Fan',
    rentAmount: 0,
    status: 'Available'
  });

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'rooms'), 
      (snap) => {
        const roomData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room));
        setRooms(roomData.sort((a, b) => a.roomNumber.localeCompare(b.roomNumber)));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'rooms')
    );
    return unsubscribe;
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRoom) {
        await updateDoc(doc(db, 'rooms', editingRoom.id), formData);
      } else {
        await addDoc(collection(db, 'rooms'), formData);
      }
      setIsAddOpen(false);
      setEditingRoom(null);
      setFormData({ roomNumber: '', floor: '', type: 'Fan', rentAmount: 0, status: 'Available' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'rooms');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this room?')) return;
    try {
      await deleteDoc(doc(db, 'rooms', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'rooms');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Available': return 'bg-green-100 text-green-700 border-green-200';
      case 'Occupied': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Maintenance': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100'
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <h3 className="font-serif text-2xl font-medium">Room Management</h3>
          <p className="text-sm text-gray-500 italic">Manage all rooms in your dormitory</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) { setEditingRoom(null); setFormData({ roomNumber: '', floor: '', type: 'Fan', rentAmount: 0, status: 'Available' }); }
        }}>
          <DialogTrigger asChild>
            <Button className="bg-[#5A5A40] rounded-full hover:bg-[#4a4a34]">
              <Plus className="mr-2 h-4 w-4" /> Add Room
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md bg-[#F5F5F0]">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">{editingRoom ? 'Edit Room' : 'Add New Room'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Room Number</label>
                  <Input 
                    required 
                    value={formData.roomNumber} 
                    onChange={e => setFormData({...formData, roomNumber: e.target.value})}
                    className="bg-white border-[#5A5A40]/10"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Floor</label>
                  <Input 
                    required 
                    value={formData.floor} 
                    onChange={e => setFormData({...formData, floor: e.target.value})}
                    className="bg-white border-[#5A5A40]/10"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Room Type</label>
                <Select value={formData.type} onValueChange={v => setFormData({...formData, type: v as any})}>
                  <SelectTrigger className="bg-white border-[#5A5A40]/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Fan">Fan</SelectItem>
                    <SelectItem value="Air Conditioned">Air Conditioned</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Monthly Rent (฿)</label>
                <Input 
                  type="number" 
                  required 
                  value={formData.rentAmount} 
                  onChange={e => setFormData({...formData, rentAmount: Number(e.target.value)})}
                  className="bg-white border-[#5A5A40]/10"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Status</label>
                <Select value={formData.status} onValueChange={v => setFormData({...formData, status: v as any})}>
                  <SelectTrigger className="bg-white border-[#5A5A40]/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Available">Available</SelectItem>
                    <SelectItem value="Occupied">Occupied</SelectItem>
                    <SelectItem value="Maintenance">Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full bg-[#5A5A40] hover:bg-[#4a4a34] mt-2">
                {editingRoom ? 'Update Room' : 'Add Room'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white rounded-xl shadow-sm border-none overflow-hidden">
        <Table>
          <TableHeader className="bg-gray-50">
            <TableRow>
              <TableHead className="font-serif italic">Room</TableHead>
              <TableHead className="font-serif italic text-center">Floor</TableHead>
              <TableHead className="font-serif italic">Type</TableHead>
              <TableHead className="font-serif italic text-right">Rent</TableHead>
              <TableHead className="font-serif italic text-center">Status</TableHead>
              <TableHead className="text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rooms.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-gray-400 font-serif italic">
                  No rooms added yet. Click 'Add Room' to start.
                </TableCell>
              </TableRow>
            ) : (
              rooms.map((room) => (
                <TableRow key={room.id} className="hover:bg-gray-50/50 transition-colors">
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Home className="h-4 w-4 text-gray-400" />
                      {room.roomNumber}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">{room.floor}</TableCell>
                  <TableCell>{room.type}</TableCell>
                  <TableCell className="text-right">฿{room.rentAmount.toLocaleString()}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className={getStatusColor(room.status)}>
                      {room.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => { setEditingRoom(room); setFormData(room); setIsAddOpen(true); }}
                      className="text-gray-400 hover:text-blue-600 hover:bg-blue-50"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => handleDelete(room.id)}
                      className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
