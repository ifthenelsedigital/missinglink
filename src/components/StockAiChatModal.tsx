// src/components/StockAiChatModal.tsx
import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IndianStock } from '../data/indianStocks';
import { askStockQuestion, ChatMessage } from '../services/geminiResearch';
import { useTheme } from '../theme/ThemeContext';
import { createTypography, FontFamily } from '../theme/typography';
import { FormattedAiText } from './FormattedAiText';
import { StockLogo } from './StockLogo';

const STARTER_PROMPTS = [
  'Main supply-chain risks?',
  'Who are the key peers?',
  'Explain the business model',
  'Impact of raw-material inflation?',
];

export function StockAiChatModal({
  visible,
  stock,
  onClose,
}: {
  visible: boolean;
  stock: IndianStock;
  onClose: () => void;
}) {
  const { colors, isDark } = useTheme();
  const type = useMemo(() => createTypography(colors), [colors]);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const idCounterRef = useRef(0);

  const [threadsByTicker, setThreadsByTicker] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const messages = threadsByTicker[stock.ticker] ?? [];
  const activeBtnText = isDark ? '#041918' : '#FFFFFF';

  const sendQuestion = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${++idCounterRef.current}`,
      role: 'user',
      text: q,
    };

    const currentHistory = threadsByTicker[stock.ticker] ?? [];
    const nextHistory = [...currentHistory, userMsg];

    setThreadsByTicker((prev) => ({
      ...prev,
      [stock.ticker]: nextHistory,
    }));
    setInput('');
    setSending(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);

    const res = await askStockQuestion(stock, currentHistory, q);
    const botMsg: ChatMessage = {
      id: `a-${++idCounterRef.current}`,
      role: 'assistant',
      text: res.reply,
    };

    setThreadsByTicker((prev) => ({
      ...prev,
      [stock.ticker]: [...nextHistory, botMsg],
    }));
    setSending(false);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[styles.handle, { backgroundColor: colors.borderHighlight }]}
          />

          {/* Modal Header */}
          <View style={[styles.headerRow, { borderBottomColor: colors.border }]}>
            <StockLogo ticker={stock.ticker} name={stock.name} size={34} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={type.headlineSmall} numberOfLines={1}>
                Missing Link AI
              </Text>
              <Text style={type.bodySmall} numberOfLines={1}>
                Ask about {stock.name} ({stock.ticker})
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[
                styles.closeBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Messages */}
          <ScrollView
            ref={scrollRef}
            style={styles.messagesScroll}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Text
                  style={[
                    type.bodySmall,
                    { color: colors.textSecondary, marginBottom: 12 },
                  ]}
                >
                  Ask factual questions about {stock.ticker}&apos;s business segments,
                  supply-chain dependencies, competitors, or operational risks.
                </Text>
                <View style={styles.startersWrap}>
                  {STARTER_PROMPTS.map((prompt) => (
                    <Pressable
                      key={prompt}
                      onPress={() => sendQuestion(prompt)}
                      style={[
                        styles.starterChip,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.borderHighlight,
                        },
                      ]}
                    >
                      <Ionicons
                        name="chatbubble-ellipses-outline"
                        size={13}
                        color={colors.accent}
                      />
                      <Text
                        style={[
                          type.labelSmall,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {prompt}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : (
              messages.map((m) =>
                m.role === 'user' ? (
                  <View
                    key={m.id}
                    style={[
                      styles.userBubble,
                      { backgroundColor: colors.accent },
                    ]}
                  >
                    <Text
                      style={[
                        type.bodySmall,
                        { color: activeBtnText, fontFamily: FontFamily.medium },
                      ]}
                    >
                      {m.text}
                    </Text>
                  </View>
                ) : (
                  <View
                    key={m.id}
                    style={[
                      styles.botBubble,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <FormattedAiText text={m.text} />
                  </View>
                ),
              )
            )}

            {sending && (
              <View
                style={[
                  styles.botBubble,
                  styles.typingRow,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <ActivityIndicator size="small" color={colors.accent} />
                <Text style={[type.bodySmall, { color: colors.textMuted }]}>
                  Thinking...
                </Text>
              </View>
            )}
          </ScrollView>

          {/* Input Bar */}
          <View style={styles.inputSection}>
            <View
              style={[
                styles.inputBox,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder={`Ask anything about ${stock.ticker}...`}
                placeholderTextColor={colors.textMuted}
                style={[type.bodyMedium, styles.textInput, { color: colors.textPrimary }]}
                multiline={false}
                returnKeyType="send"
                onSubmitEditing={() => sendQuestion(input)}
              />
              <Pressable
                onPress={() => sendQuestion(input)}
                disabled={sending || !input.trim()}
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: colors.accent,
                    opacity: sending || !input.trim() ? 0.5 : 1,
                  },
                ]}
              >
                <Ionicons name="send" size={15} color={activeBtnText} />
              </Pressable>
            </View>
            <Text
              style={[
                type.bodySmall,
                { color: colors.textMuted, fontSize: 10.5, marginTop: 6 },
              ]}
            >
              For informational &amp; research purposes only. Not SEBI-registered investment advice.
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 10, 10, 0.58)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  dismissArea: {
    flex: 1,
    width: '100%',
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '84%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingTop: 10,
    paddingBottom: 18,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messagesScroll: {
    minHeight: 220,
    maxHeight: 420,
  },
  messagesContent: {
    padding: 16,
    gap: 10,
  },
  emptyWrap: {
    paddingVertical: 8,
  },
  startersWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  starterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '84%',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 14,
    borderBottomRightRadius: 4,
  },
  botBubble: {
    alignSelf: 'flex-start',
    maxWidth: '92%',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 14,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputSection: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 6,
    height: 46,
  },
  textInput: {
    flex: 1,
    paddingVertical: 0,
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
