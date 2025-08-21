import React from 'react';
import { AlertTriangle, Package } from 'lucide-react';
import { Item } from '../types';

interface InventoryAlertProps {
  items: Item[];
  lowStockThreshold?: number;
}

const InventoryAlert: React.FC<InventoryAlertProps> = ({ 
  items, 
  lowStockThreshold = 10 
}) => {
  const lowStockItems = items.filter(item => 
    item.qtyOnHand <= lowStockThreshold && item.qtyOnHand > 0
  );
  
  const outOfStockItems = items.filter(item => item.qtyOnHand === 0);

  if (lowStockItems.length === 0 && outOfStockItems.length === 0) {
    return null;
  }

  return (
    <div className="mb-6">
      {outOfStockItems.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <div className="flex items-center mb-2">
            <AlertTriangle className="h-5 w-5 text-red-500 mr-2" />
            <h3 className="text-lg font-medium text-red-800">
              Out of Stock ({outOfStockItems.length} items)
            </h3>
          </div>
          <div className="space-y-1">
            {outOfStockItems.map(item => (
              <div key={item.id} className="text-sm text-red-700">
                <span className="font-medium">{item.sku}</span> - {item.name}
              </div>
            ))}
          </div>
        </div>
      )}
      
      {lowStockItems.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center mb-2">
            <Package className="h-5 w-5 text-yellow-500 mr-2" />
            <h3 className="text-lg font-medium text-yellow-800">
              Low Stock Alert ({lowStockItems.length} items)
            </h3>
          </div>
          <div className="space-y-1">
            {lowStockItems.map(item => (
              <div key={item.id} className="text-sm text-yellow-700">
                <span className="font-medium">{item.sku}</span> - {item.name} 
                <span className="ml-2 text-yellow-600">({item.qtyOnHand} remaining)</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryAlert;