import { AppText } from '@/components/AppText';

type Props = {
  children: string;
  color?: string;
};

export function Eyebrow({ children, color }: Props) {
  return (
    <AppText
      variant="eyebrow"
      muted={!color}
      style={color ? { color } : undefined}
    >
      {children.toLocaleUpperCase()}
    </AppText>
  );
}
