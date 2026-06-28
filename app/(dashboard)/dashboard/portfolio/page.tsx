"use client";

import { useState } from "react";
import {
  Text,
  Group,
  Button,
  Stack,
  Paper,
  Table,
  Badge,
  ActionIcon,
  Menu,
  SimpleGrid,
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import {
  IconPlus,
  IconDots,
  IconPencil,
  IconTrash,
  IconRefresh,
  IconArrowsExchange,
} from "@tabler/icons-react";
import {
  useDeletePortfolioHolding,
  usePortfolio,
  usePsxSyncStatus,
} from "@/hooks/use-portfolio";
import { useUserCurrency, useCurrencyConversion, useAccounts } from "@/hooks/use-finance";
import { OpeningPositionModal } from "@/components/portfolio/opening-position-modal";
import { StockTransactionModal } from "@/components/portfolio/stock-transaction-modal";
import { HoldingNotesModal } from "@/components/portfolio/holding-notes-modal";
import { NoInvestmentAccountPrompt } from "@/components/portfolio/no-investment-account-prompt";
import { AccountFormModal } from "@/components/accounts/account-form-modal";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { SummaryMetric } from "@/components/ui/money-value";
import { formatCurrency } from "@/lib/utils/currency";
import { BalanceHistoryChart } from "@/components/charts/finance-charts";
import type { PortfolioHolding } from "@/types";

const TX_TYPE_LABELS: Record<string, string> = {
  OPENING: "Opening",
  BUY: "Buy",
  SELL: "Sell",
};

export default function PortfolioPage() {
  const { currency } = useUserCurrency();
  const { formatConverted } = useCurrencyConversion();
  const { data, isLoading, refetch, isFetching } = usePortfolio();
  const { data: accounts = [], isLoading: accountsLoading } = useAccounts();
  const { data: syncStatus } = usePsxSyncStatus();
  const deleteMutation = useDeletePortfolioHolding();
  const [openingOpened, { open: openOpening, close: closeOpening }] = useDisclosure(false);
  const [txOpened, { open: openTx, close: closeTx }] = useDisclosure(false);
  const [notesOpened, { open: openNotes, close: closeNotes }] = useDisclosure(false);
  const [accountOpened, { open: openAccount, close: closeAccount }] = useDisclosure(false);
  const [txHolding, setTxHolding] = useState<PortfolioHolding | null>(null);
  const [notesHolding, setNotesHolding] = useState<PortfolioHolding | null>(null);

  const hasInvestmentAccounts = accounts.some(
    (account) => account.type === "INVESTMENT" && account.isActive,
  );

  const handleDelete = (holding: PortfolioHolding) => {
    modals.openConfirmModal({
      title: "Remove holding",
      children: (
        <Text size="sm">
          {holding.shares > 0
            ? `Sell all ${holding.symbol} shares before removing this holding.`
            : `Remove ${holding.symbol} from your portfolio?`}
        </Text>
      ),
      labels: { confirm: "Remove", cancel: "Cancel" },
      confirmProps: { color: "red", disabled: holding.shares > 0 },
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(holding.id);
          notifications.show({ title: "Removed", message: "Holding deleted", color: "teal" });
        } catch (error) {
          notifications.show({
            title: "Error",
            message: error instanceof Error ? error.message : "Failed",
            color: "red",
          });
        }
      },
    });
  };

  const openTransaction = (holding?: PortfolioHolding) => {
    setTxHolding(holding ?? null);
    openTx();
  };

  const openNotesModal = (holding: PortfolioHolding) => {
    setNotesHolding(holding);
    openNotes();
  };

  return (
    <Stack gap="lg">
      <PageHeader
        title="PSX Portfolio"
        description="Track Pakistan Stock Exchange holdings with hourly market data"
        actions={
          hasInvestmentAccounts ? (
            <Group>
              <Button
                variant="light"
                leftSection={<IconRefresh size={16} />}
                loading={isFetching}
                onClick={() => refetch()}
              >
                Refresh
              </Button>
              <Button
                variant="default"
                leftSection={<IconArrowsExchange size={16} />}
                onClick={() => openTransaction()}
              >
                Record transaction
              </Button>
              <Button leftSection={<IconPlus size={16} />} onClick={openOpening}>
                Add existing position
              </Button>
            </Group>
          ) : null
        }
      />

      {syncStatus && (
        <Text size="xs" c="dimmed">
          Last PSX sync: {syncStatus.status} · {syncStatus.quotesUpserted} quotes ·{" "}
          {syncStatus.finishedAt ? new Date(syncStatus.finishedAt).toLocaleString() : "in progress"}
        </Text>
      )}

      {isLoading || accountsLoading || !data ? (
        <Text c="dimmed">Loading portfolio...</Text>
      ) : !hasInvestmentAccounts ? (
        <NoInvestmentAccountPrompt onCreateAccount={openAccount} />
      ) : (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
            <Paper p="md" radius="lg" withBorder>
              <SummaryMetric
                label="Market value (PKR)"
                amount={data.totalMarketValue}
                currency="PKR"
                labelTransform="none"
                amountSize="xl"
                footer={
                  <Text size="xs" c="dimmed">
                    ≈ {formatConverted(data.totalMarketValue, "PKR")} in {currency}
                  </Text>
                }
              />
            </Paper>
            <Paper p="md" radius="lg" withBorder>
              <SummaryMetric
                label="Cost basis"
                amount={data.totalCostBasis}
                currency="PKR"
                labelTransform="none"
                amountSize="xl"
              />
            </Paper>
            <Paper p="md" radius="lg" withBorder>
              <SummaryMetric
                label="Unrealized P/L"
                amount={data.totalGain}
                currency="PKR"
                labelTransform="none"
                amountSize="xl"
                amountColor={data.totalGain >= 0 ? "teal" : "red"}
                footer={
                  <Text size="xs" c="dimmed">{data.totalGainPct.toFixed(2)}%</Text>
                }
              />
            </Paper>
            <Paper p="md" radius="lg" withBorder>
              <Text size="xs" c="dimmed">Holdings</Text>
              <Title order={3}>{data.holdings.length}</Title>
              {data.lastQuoteAt && (
                <Text size="xs" c="dimmed">
                  Quotes: {new Date(data.lastQuoteAt).toLocaleString()}
                </Text>
              )}
            </Paper>
          </SimpleGrid>

          {data.history.length > 1 && (
            <BalanceHistoryChart
              title="Portfolio value history (PKR)"
              currency="PKR"
              data={data.history.map((point) => ({
                month: point.date.slice(5, 13),
                balance: point.value,
              }))}
            />
          )}

          {data.holdings.length === 0 ? (
            <EmptyState
              title="No PSX holdings yet"
              description="Add an existing position or record a buy transaction to start tracking."
              action={
                <Group>
                  <Button variant="default" onClick={() => openTransaction()}>
                    Record buy
                  </Button>
                  <Button leftSection={<IconPlus size={16} />} onClick={openOpening}>
                    Add existing position
                  </Button>
                </Group>
              }
            />
          ) : (
            <Paper p="md" radius="lg" withBorder>
              <Table.ScrollContainer minWidth={900}>
                <Table>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Symbol</Table.Th>
                      <Table.Th>Account</Table.Th>
                      <Table.Th>Shares</Table.Th>
                      <Table.Th>Price</Table.Th>
                      <Table.Th>Value</Table.Th>
                      <Table.Th>P/L</Table.Th>
                      <Table.Th>Day</Table.Th>
                      <Table.Th />
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {data.holdings.map((holding) => (
                      <Table.Tr key={holding.id}>
                        <Table.Td>
                          <Text fw={600}>{holding.symbol}</Text>
                          <Text size="xs" c="dimmed">{holding.name}</Text>
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm">{holding.accountName}</Text>
                        </Table.Td>
                        <Table.Td>{holding.shares.toLocaleString()}</Table.Td>
                        <Table.Td>{formatCurrency(holding.price, "PKR")}</Table.Td>
                        <Table.Td>{formatCurrency(holding.marketValue, "PKR")}</Table.Td>
                        <Table.Td c={holding.gain >= 0 ? "teal" : "red"}>
                          {formatCurrency(holding.gain, "PKR")}
                          <Text size="xs">{holding.gainPct.toFixed(2)}%</Text>
                        </Table.Td>
                        <Table.Td>
                          <Badge color={holding.changePct >= 0 ? "teal" : "red"} variant="light">
                            {holding.changePct.toFixed(2)}%
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <Menu position="bottom-end">
                            <Menu.Target>
                              <ActionIcon variant="subtle" color="gray">
                                <IconDots size={16} />
                              </ActionIcon>
                            </Menu.Target>
                            <Menu.Dropdown>
                              <Menu.Item
                                leftSection={<IconArrowsExchange size={14} />}
                                onClick={() => openTransaction(holding)}
                              >
                                Record transaction
                              </Menu.Item>
                              <Menu.Item
                                leftSection={<IconPencil size={14} />}
                                onClick={() => openNotesModal(holding)}
                              >
                                Edit notes
                              </Menu.Item>
                              <Menu.Item
                                color="red"
                                leftSection={<IconTrash size={14} />}
                                disabled={holding.shares > 0}
                                onClick={() => handleDelete(holding)}
                              >
                                Remove
                              </Menu.Item>
                            </Menu.Dropdown>
                          </Menu>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            </Paper>
          )}

          {data.transactions.length > 0 && (
            <Paper p="md" radius="lg" withBorder>
              <Title order={4} mb="md">Transaction history</Title>
              <Table.ScrollContainer minWidth={800}>
                <Table>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Date</Table.Th>
                      <Table.Th>Type</Table.Th>
                      <Table.Th>Symbol</Table.Th>
                      <Table.Th>Account</Table.Th>
                      <Table.Th>Shares</Table.Th>
                      <Table.Th>Price</Table.Th>
                      <Table.Th>Amount</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {data.transactions.map((tx) => (
                      <Table.Tr key={tx.id}>
                        <Table.Td>{new Date(tx.date).toLocaleDateString()}</Table.Td>
                        <Table.Td>
                          <Badge
                            variant="light"
                            color={
                              tx.type === "SELL" ? "orange" : tx.type === "BUY" ? "teal" : "blue"
                            }
                          >
                            {TX_TYPE_LABELS[tx.type] ?? tx.type}
                          </Badge>
                        </Table.Td>
                        <Table.Td fw={600}>{tx.holding?.symbol ?? "—"}</Table.Td>
                        <Table.Td>{tx.holding?.accountName ?? "—"}</Table.Td>
                        <Table.Td>{tx.shares.toLocaleString()}</Table.Td>
                        <Table.Td>{formatCurrency(tx.pricePerShare, "PKR")}</Table.Td>
                        <Table.Td>{formatCurrency(tx.totalAmount, "PKR")}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            </Paper>
          )}
        </>
      )}

      <OpeningPositionModal opened={openingOpened} onClose={closeOpening} />
      <StockTransactionModal
        opened={txOpened}
        onClose={() => {
          closeTx();
          setTxHolding(null);
        }}
        holdings={data?.holdings ?? []}
        defaultHolding={txHolding}
      />
      <HoldingNotesModal
        opened={notesOpened}
        onClose={() => {
          closeNotes();
          setNotesHolding(null);
        }}
        holding={notesHolding}
      />
      <AccountFormModal
        opened={accountOpened}
        onClose={closeAccount}
        defaultType="INVESTMENT"
      />
    </Stack>
  );
}
