import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { SaunaLogForm } from '../components/SaunaLogForm';
import { useSettings } from '../components/SettingsProvider';
import type { RootStackParamList } from '../navigation/types';
import { createSaunaLog } from '../storage/saunaLogStorage';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateLog'>;

export const CreateLogScreen = ({ navigation }: Props) => {
  const { recorded, pattern } = useSettings();
  return (
    <SaunaLogForm
      onSubmit={async (input) => {
        const { log, total } = await createSaunaLog(input, pattern);
        navigation.replace('LogDetail', { logId: log.id });
        recorded(total);
      }}
      submitLabel="記録する"
    />
  );
};
