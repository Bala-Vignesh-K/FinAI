"use client"

import type React from "react"
import { View, Text, StyleSheet } from "react-native"

interface SwipeableExpenseCardProps {
  expense: {
    id: string
    description: string
    total_amount: number
    paid_by: string
    paid_by_name: string
    expense_date: string
    participants_count: number
    created_at: string
    original_expense_id: string | null
    settled_participants?: string[]
  }
  onEdit: () => void
  onDelete: () => void
  onClick?: () => void
}

const SwipeableExpenseCard: React.FC<SwipeableExpenseCardProps> = ({ expense, onEdit, onDelete, onClick }) => {
  return (
    <View style={styles.card} onClick={onClick}>
      <Text style={styles.description}>{expense.description}</Text>
      <Text style={styles.amount}>${expense.total_amount}</Text>
      <Text style={styles.paidBy}>Paid by: {expense.paid_by_name}</Text>
      <Text style={styles.date}>Date: {expense.expense_date}</Text>
      <Text style={styles.participants}>Participants: {expense.participants_count}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ccc",
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    fontWeight: "bold",
  },
  amount: {
    fontSize: 16,
    color: "#333",
  },
  paidBy: {
    fontSize: 14,
    color: "#666",
  },
  date: {
    fontSize: 14,
    color: "#666",
  },
  participants: {
    fontSize: 14,
    color: "#666",
  },
})

export default SwipeableExpenseCard
