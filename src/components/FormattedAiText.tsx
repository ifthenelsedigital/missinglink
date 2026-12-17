// src/components/FormattedAiText.tsx
import React from 'react';
import { StyleSheet, Text, TextStyle, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';

function stripStrayMarkdown(input: string): string {
  return input.replace(/[*_`]+/g, '');
}

function renderInlineFormatted(
  line: string,
  baseStyle: TextStyle,
  boldColor: string,
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const boldPattern = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = boldPattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      const plain = stripStrayMarkdown(line.slice(lastIndex, match.index));
      if (plain) {
        nodes.push(<Text key={`p-${keyIdx++}`}>{plain}</Text>);
      }
    }
    const boldInner = stripStrayMarkdown(match[1]);
    if (boldInner) {
      nodes.push(
        <Text
          key={`b-${keyIdx++}`}
          style={{ fontFamily: FontFamily.bold, color: boldColor }}
        >
          {boldInner}
        </Text>,
      );
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < line.length) {
    const tail = stripStrayMarkdown(line.slice(lastIndex));
    if (tail) {
      nodes.push(<Text key={`t-${keyIdx++}`}>{tail}</Text>);
    }
  }

  if (nodes.length === 0) {
    return [<Text key="empty">{stripStrayMarkdown(line)}</Text>];
  }

  return nodes;
}

export function FormattedAiText({ text }: { text: string }) {
  const { colors } = useTheme();
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const bodyStyle: TextStyle = {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 20,
    color: colors.textSecondary,
  };

  return (
    <View style={styles.container}>
      {lines.map((rawLine, idx) => {
        const headingMatch = /^#{1,4}\s+(.+)$/.exec(rawLine);
        if (headingMatch) {
          return (
            <Text
              key={`h-${idx}`}
              style={[
                styles.heading,
                { color: colors.textPrimary },
              ]}
            >
              {stripStrayMarkdown(headingMatch[1])}
            </Text>
          );
        }

        const bulletMatch = /^(?:[-*•]|\d+\.)\s+(.+)$/.exec(rawLine);
        if (bulletMatch) {
          return (
            <View key={`li-${idx}`} style={styles.bulletRow}>
              <View
                style={[styles.bulletDot, { backgroundColor: colors.accent }]}
              />
              <Text style={[bodyStyle, styles.bulletText]}>
                {renderInlineFormatted(
                  bulletMatch[1],
                  bodyStyle,
                  colors.textPrimary,
                )}
              </Text>
            </View>
          );
        }

        return (
          <Text key={`p-${idx}`} style={bodyStyle}>
            {renderInlineFormatted(rawLine, bodyStyle, colors.textPrimary)}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  heading: {
    fontFamily: FontFamily.bold,
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 2,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
  },
});
