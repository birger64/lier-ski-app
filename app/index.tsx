import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { initialTab, type TabPath } from '../src/navigation';

export default function Start() {
  const [tab, setTab] = useState<TabPath>();
  useEffect(() => {
    void initialTab().then(setTab);
  }, []);
  return tab ? <Redirect href={tab} /> : null;
}
