import { Text, type TextProps } from 'react-native';
import { colors, typeScale } from '@/theme/tokens';

export type TextVariant = keyof typeof typeScale;

type Props = TextProps & {
  variant?: TextVariant;
  muted?: boolean;
};

export function AppText({
  variant = 'body',
  muted = false,
  style,
  ...props
}: Props) {
  return (
    <Text
      {...props}
      style={[
        typeScale[variant],
        { color: muted ? colors.muted : colors.ink },
        style,
      ]}
    />
  );
}
