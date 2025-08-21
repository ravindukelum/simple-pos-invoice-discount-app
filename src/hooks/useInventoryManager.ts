import { useState, useCallback } from 'react';
import { Item, Sale } from '../types';
import { useErrorHandler } from './useErrorHandler';

interface StockAdjustment {
  id: string;
  itemId: string;
  previousQuantity: number;
  newQuantity: number;
  reason: string;
  timestamp: string;
  type: 'manual' | 'sale' | 'return';
}

interface InventoryStats {
  totalItems: number;
  totalValue: number;
  lowStockItems: number;
  outOfStockItems: number;
  averageStockLevel: number;
}

export const useInventoryManager = (
  items: Item[],
  onUpdateItem: (id: string, updates: Partial<Item>) => void,
  lowStockThreshold: number = 10
) => {
  const [stockAdjustments, setStockAdjustments] = useState<StockAdjustment[]>([]);
  const { showError, showSuccess, showWarning } = useErrorHandler();

  // Check if item has sufficient stock for sale
  const checkStockAvailability = useCallback((itemId: string, requestedQty: number): boolean => {
    const item = items.find(i => i.id === itemId);
    return item ? item.qtyOnHand >= requestedQty : false;
  }, [items]);

  // Get low stock items
  const getLowStockItems = useCallback((): Item[] => {
    return items.filter(item => 
      item.qtyOnHand <= lowStockThreshold && item.qtyOnHand > 0
    );
  }, [items, lowStockThreshold]);

  // Get out of stock items
  const getOutOfStockItems = useCallback((): Item[] => {
    return items.filter(item => item.qtyOnHand === 0);
  }, [items]);

  // Calculate inventory statistics
  const getInventoryStats = useCallback((): InventoryStats => {
    const totalItems = items.length;
    const totalValue = items.reduce((sum, item) => sum + (item.buy * item.qtyOnHand), 0);
    const lowStockItems = getLowStockItems().length;
    const outOfStockItems = getOutOfStockItems().length;
    const averageStockLevel = totalItems > 0 
      ? items.reduce((sum, item) => sum + item.qtyOnHand, 0) / totalItems 
      : 0;

    return {
      totalItems,
      totalValue,
      lowStockItems,
      outOfStockItems,
      averageStockLevel
    };
  }, [items, getLowStockItems, getOutOfStockItems]);

  // Adjust stock manually
  const adjustStock = useCallback((
    itemId: string, 
    newQuantity: number, 
    reason: string
  ): boolean => {
    try {
      const item = items.find(i => i.id === itemId);
      if (!item) {
        showError('Item not found');
        return false;
      }

      if (newQuantity < 0) {
        showError('Stock quantity cannot be negative');
        return false;
      }

      const adjustment: StockAdjustment = {
        id: `adj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        itemId,
        previousQuantity: item.qtyOnHand,
        newQuantity,
        reason,
        timestamp: new Date().toISOString(),
        type: 'manual'
      };

      setStockAdjustments(prev => [...prev, adjustment]);
      onUpdateItem(itemId, { qtyOnHand: newQuantity });
      
      showSuccess(`Stock adjusted for ${item.name}`);
      return true;
    } catch (error) {
      showError('Failed to adjust stock');
      return false;
    }
  }, [items, onUpdateItem, showError, showSuccess]);

  // Reduce stock for sale (with validation)
  const reduceStockForSale = useCallback((
    itemId: string, 
    quantity: number,
    saleId?: string
  ): boolean => {
    try {
      const item = items.find(i => i.id === itemId);
      if (!item) {
        showError('Item not found');
        return false;
      }

      if (!checkStockAvailability(itemId, quantity)) {
        showError(`Insufficient stock for ${item.name}. Available: ${item.qtyOnHand}, Requested: ${quantity}`);
        return false;
      }

      const newQuantity = item.qtyOnHand - quantity;
      
      const adjustment: StockAdjustment = {
        id: `sale_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        itemId,
        previousQuantity: item.qtyOnHand,
        newQuantity,
        reason: `Sale${saleId ? ` #${saleId}` : ''}`,
        timestamp: new Date().toISOString(),
        type: 'sale'
      };

      setStockAdjustments(prev => [...prev, adjustment]);
      onUpdateItem(itemId, { qtyOnHand: newQuantity });
      
      // Show warning if stock is now low
      if (newQuantity <= lowStockThreshold && newQuantity > 0) {
        showWarning(`Warning: ${item.name} is now low in stock (${newQuantity} remaining)`);
      } else if (newQuantity === 0) {
        showWarning(`Warning: ${item.name} is now out of stock`);
      }
      
      return true;
    } catch (error) {
      showError('Failed to reduce stock');
      return false;
    }
  }, [items, onUpdateItem, checkStockAvailability, lowStockThreshold, showError, showWarning]);

  // Restore stock (for returns/cancellations)
  const restoreStock = useCallback((
    itemId: string, 
    quantity: number,
    reason: string = 'Return/Cancellation'
  ): boolean => {
    try {
      const item = items.find(i => i.id === itemId);
      if (!item) {
        showError('Item not found');
        return false;
      }

      const newQuantity = item.qtyOnHand + quantity;
      
      const adjustment: StockAdjustment = {
        id: `return_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        itemId,
        previousQuantity: item.qtyOnHand,
        newQuantity,
        reason,
        timestamp: new Date().toISOString(),
        type: 'return'
      };

      setStockAdjustments(prev => [...prev, adjustment]);
      onUpdateItem(itemId, { qtyOnHand: newQuantity });
      
      showSuccess(`Stock restored for ${item.name}`);
      return true;
    } catch (error) {
      showError('Failed to restore stock');
      return false;
    }
  }, [items, onUpdateItem, showError, showSuccess]);

  // Get stock movement history for an item
  const getStockHistory = useCallback((itemId: string): StockAdjustment[] => {
    return stockAdjustments
      .filter(adj => adj.itemId === itemId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [stockAdjustments]);

  // Validate sale before processing
  const validateSale = useCallback((itemId: string, quantity: number): { isValid: boolean; error?: string } => {
    const item = items.find(i => i.id === itemId);
    
    if (!item) {
      return { isValid: false, error: 'Item not found' };
    }
    
    if (quantity <= 0) {
      return { isValid: false, error: 'Quantity must be greater than 0' };
    }
    
    if (!checkStockAvailability(itemId, quantity)) {
      return { 
        isValid: false, 
        error: `Insufficient stock. Available: ${item.qtyOnHand}, Requested: ${quantity}` 
      };
    }
    
    return { isValid: true };
  }, [items, checkStockAvailability]);

  return {
    // Stock checking
    checkStockAvailability,
    getLowStockItems,
    getOutOfStockItems,
    getInventoryStats,
    
    // Stock operations
    adjustStock,
    reduceStockForSale,
    restoreStock,
    
    // Validation
    validateSale,
    
    // History
    getStockHistory,
    stockAdjustments
  };
};