import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import '@/components/analytics-ui/analytics-ui.css';
import { stickyRailRef } from '@/components/analytics-ui/stickyRail';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch } from '@/store/hooks';
import { fetchRestaurantOrders, fetchRestaurants } from '@/store/slices/f&bSlice';
import { Loader2 } from 'lucide-react';

interface RecentOrder {
  id: number;
  restaurant_name: string;
  created_at: string;
  total_amount: number;
  status_name: string;
  restaurant_id: number;
}

export const RecentOrdersSidebar = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const baseUrl = localStorage.getItem('baseUrl');
  const token = localStorage.getItem('token');
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem("sidebarCollapsed") === "true"; } catch { return false; }
  });

  useEffect(() => {
    const fetchRecentOrders = async () => {
      if (!baseUrl || !token) return;
      
      setLoading(true);
      try {
        // First get the first restaurant ID
        const restaurantsResponse = await dispatch(fetchRestaurants({ baseUrl, token })).unwrap();
        const firstRestaurantId = restaurantsResponse[0]?.id;
        
        if (firstRestaurantId) {
          // Fetch recent orders (first page, 5 items)
          const ordersResponse = await dispatch(fetchRestaurantOrders({
            baseUrl,
            token,
            id: Number(firstRestaurantId),
            pageSize: 5,
            currentPage: 1,
            all: true,
          })).unwrap();
          
          setRecentOrders(ordersResponse.food_orders?.slice(0, 5) || []);
        }
      } catch (error) {
        console.error('Error fetching recent orders:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRecentOrders();
  }, [dispatch, baseUrl, token]);

  const handleViewOrder = (order: RecentOrder) => {
    navigate(`/vas/fnb/details/${order.restaurant_id}/restaurant-order/${order.id}`);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const currency = localStorage.getItem('currency') || '₹';

  const pillStyle = (status: string): React.CSSProperties => {
    const v = (status || '').toLowerCase();
    if (v.includes('complete') || v.includes('deliver')) return { background: '#E0F7EA', color: '#0B6B36' };
    if (v.includes('cancel') || v.includes('reject')) return { background: '#FDE3E4', color: '#A32126' };
    if (v.includes('pack') || v.includes('prepar') || v.includes('accept') || v.includes('confirm')) return { background: '#E8EFFE', color: '#2447A8' };
    if (v.includes('pending') || v.includes('placed') || v.includes('new')) return { background: '#FEF3DC', color: '#8A5B00' };
    return { background: '#F5F4F0', color: 'rgba(26,26,24,.68)' };
  };

  return (
    <div
      ref={stickyRailRef} className="an-card an-rail"
      style={{
        width: isCollapsed ? 48 : 300,
        minWidth: isCollapsed ? 48 : 300,
        padding: isCollapsed ? '12px 8px' : '18px 18px 8px',
        alignSelf: 'flex-start',
        position: 'sticky',
        top: 0,
        transition: 'width .2s',
      }}
    >
      <div
        className="flex items-center justify-between"
        style={{ marginBottom: 4, flexDirection: isCollapsed ? 'column' : 'row', gap: 8 }}
      >
        {!isCollapsed && <div className="an-title">Recent Orders</div>}
        <button
          className="an-gbtn"
          onClick={() => setIsCollapsed((v) => {
            const next = !v;
            try { localStorage.setItem("sidebarCollapsed", String(next)); } catch {}
            return next;
          })}
          title={isCollapsed ? 'Show recent orders' : 'Hide'}
          aria-label={isCollapsed ? 'Show recent orders' : 'Hide recent orders'}
        >
          {isCollapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      {!isCollapsed && (
        <div>
          {loading && (
            <div className="an-empty">
              <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'rgba(26,26,24,.48)' }} />
            </div>
          )}
          {!loading && recentOrders.length === 0 && <div className="an-empty">No recent orders found</div>}

          {!loading && recentOrders.map((order, i) => (
            <div
              key={order.id}
              onClick={() => handleViewOrder(order)}
              className="cursor-pointer"
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr auto',
                gap: '4px 12px',
                padding: '14px 4px',
                borderBottom: i === recentOrders.length - 1 ? 'none' : '1px solid rgba(26,26,24,.08)',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11, color: 'rgba(26,26,24,.48)', fontVariantNumeric: 'tabular-nums' }}>
                  Order #{order.id}
                </div>
                <div style={{ fontSize: 13, fontWeight: 500, margin: '2px 0 6px', wordBreak: 'break-word' }}>
                  {order.restaurant_name}
                </div>
                <div style={{ fontSize: 11.5, color: 'rgba(26,26,24,.68)' }}>
                  {formatDate(order.created_at)} · {formatTime(order.created_at)} · {currency} {order.total_amount}
                </div>
              </div>
              <div>
                <span
                  style={{
                    ...pillStyle(order.status_name),
                    fontSize: 11.5,
                    fontWeight: 500,
                    padding: '4px 10px',
                    borderRadius: 999,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {order.status_name}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
