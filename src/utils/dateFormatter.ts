import { BusinessSettings } from '../types';

export class DateFormatter {
  private settings: BusinessSettings;

  constructor(settings: BusinessSettings) {
    this.settings = settings;
  }

  /**
   * Format a date based on business settings
   */
  formatDate(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const format = this.settings.dateFormat || 'DD/MM/YYYY';

    const day = dateObj.getDate().toString().padStart(2, '0');
    const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const year = dateObj.getFullYear().toString();

    switch (format) {
      case 'DD/MM/YYYY':
        return `${day}/${month}/${year}`;
      case 'MM/DD/YYYY':
        return `${month}/${day}/${year}`;
      case 'YYYY-MM-DD':
        return `${year}-${month}-${day}`;
      case 'DD-MM-YYYY':
        return `${day}-${month}-${year}`;
      default:
        return `${day}/${month}/${year}`;
    }
  }

  /**
   * Format time based on business settings
   */
  formatTime(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const timeFormat = this.settings.timeFormat || '12h';

    if (timeFormat === '24h') {
      const hours = dateObj.getHours().toString().padStart(2, '0');
      const minutes = dateObj.getMinutes().toString().padStart(2, '0');
      return `${hours}:${minutes}`;
    } else {
      return dateObj.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    }
  }

  /**
   * Format date and time together
   */
  formatDateTime(date: Date | string): string {
    return `${this.formatDate(date)} ${this.formatTime(date)}`;
  }

  /**
   * Parse a formatted date string back to Date object
   */
  parseDate(formattedDate: string): Date | null {
    const format = this.settings.dateFormat || 'DD/MM/YYYY';
    
    let day: string, month: string, year: string;
    
    try {
      switch (format) {
        case 'DD/MM/YYYY':
          [day, month, year] = formattedDate.split('/');
          break;
        case 'MM/DD/YYYY':
          [month, day, year] = formattedDate.split('/');
          break;
        case 'YYYY-MM-DD':
          [year, month, day] = formattedDate.split('-');
          break;
        case 'DD-MM-YYYY':
          [day, month, year] = formattedDate.split('-');
          break;
        default:
          [day, month, year] = formattedDate.split('/');
      }

      const dateObj = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      
      // Validate the date
      if (isNaN(dateObj.getTime())) {
        return null;
      }
      
      return dateObj;
    } catch {
      return null;
    }
  }

  /**
   * Get today's date in the configured format
   */
  getToday(): string {
    return this.formatDate(new Date());
  }

  /**
   * Get current date and time in the configured format
   */
  getNow(): string {
    return this.formatDateTime(new Date());
  }

  /**
   * Format date for input fields (always YYYY-MM-DD)
   */
  formatForInput(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const year = dateObj.getFullYear();
    const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const day = dateObj.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Get relative date (e.g., "2 days ago", "in 3 days")
   */
  getRelativeDate(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diffInMs = dateObj.getTime() - now.getTime();
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) {
      return 'Today';
    } else if (diffInDays === 1) {
      return 'Tomorrow';
    } else if (diffInDays === -1) {
      return 'Yesterday';
    } else if (diffInDays > 1) {
      return `In ${diffInDays} days`;
    } else {
      return `${Math.abs(diffInDays)} days ago`;
    }
  }

  /**
   * Check if a date is today
   */
  isToday(date: Date | string): boolean {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const today = new Date();
    
    return dateObj.getDate() === today.getDate() &&
           dateObj.getMonth() === today.getMonth() &&
           dateObj.getFullYear() === today.getFullYear();
  }

  /**
   * Get date range string
   */
  formatDateRange(startDate: Date | string, endDate: Date | string): string {
    return `${this.formatDate(startDate)} - ${this.formatDate(endDate)}`;
  }
}

/**
 * Create a date formatter instance
 */
export const createDateFormatter = (settings: BusinessSettings): DateFormatter => {
  return new DateFormatter(settings);
};

/**
 * Default date formatter with basic settings
 */
export const defaultDateFormatter = new DateFormatter({
  currency: 'USD',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '12h'
});