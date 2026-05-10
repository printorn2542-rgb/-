import { useState, useEffect } from 'react';
import { collection, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';

export function SettingsPanel() {
  const [settings, setSettings] = useState<Settings>({
    electricityRate: 8,
    waterRate: 20,
    baseWaterFee: 100
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    async function fetchSettings() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'global'));
        if (snap.exists()) {
          setSettings(snap.data() as Settings);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'settings');
      }
    }
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'global'), settings);
      alert('Settings saved successfully!');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Card className="border-none shadow-sm">
        <CardHeader>
          <CardTitle className="font-serif text-2xl">Utility Rates</CardTitle>
          <CardDescription className="italic">Set the unit rates for electricity and water billing</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Electricity Rate (Baht per Unit)</label>
            <Input 
              type="number" 
              value={settings.electricityRate}
              onChange={e => setSettings({...settings, electricityRate: Number(e.target.value)})}
              className="bg-gray-50 border-[#5A5A40]/10"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Water Rate (Baht per Unit)</label>
            <Input 
              type="number" 
              value={settings.waterRate}
              onChange={e => setSettings({...settings, waterRate: Number(e.target.value)})}
              className="bg-gray-50 border-[#5A5A40]/10"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Base Water Fee (Baht)</label>
            <Input 
              type="number" 
              value={settings.baseWaterFee}
              onChange={e => setSettings({...settings, baseWaterFee: Number(e.target.value)})}
              className="bg-gray-50 border-[#5A5A40]/10"
            />
            <p className="text-[10px] text-gray-400 italic">Minimum charge if water usage is low</p>
          </div>
          <Button 
            onClick={handleSave} 
            disabled={isSaving}
            className="w-full bg-[#5A5A40] hover:bg-[#4a4a34] mt-4"
          >
            {isSaving ? 'Saving...' : 'Save Settings'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
