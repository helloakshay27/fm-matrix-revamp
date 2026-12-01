import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  Car,
  Users,
  Calendar,
  MapPin,
  AlertCircle,
  Eye,
  Download,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import axios from "axios";

// Interface for Month-wise Rides
interface MonthWiseRide {
  id: number;
  status: string;
  start_location: string;
  end_location: string;
  start_time: string;
  end_time: string;
  available_seats: number;
  price: number;
  driver: {
    id: number;
    name: string;
    profile_image_url: string;
  };
  vehicle: {
    car_model_name: string;
    registration_number: string;
  };
}

interface MonthWiseDate {
  date: string;
  rides: MonthWiseRide[];
}

interface MonthWiseRidesResponse {
  dates: MonthWiseDate[];
}

// fetchMonthWiseRides is now inside the component to access state

import carGrayImage from "@/assets/car_gray.png";
import carRedImage from "@/assets/car_red.png";
import carBlackImage from "@/assets/car_black.png";
import carBeigeImage from "@/assets/car_beige.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { EnhancedTaskTable } from "@/components/enhanced-table/EnhancedTaskTable";

interface RideRecord {
  id: string;
  driver: string;
  registrationNumber: string;
  passengers: string;
  leavingFrom: string;
  destination: string;
  carImage: string;
  status: string;
  reportedBy?: string;
  reportedAgainst?: string;
  issueDescription?: string;
  reportTime?: string;
  reportDate?: string;
  reporterContact?: string;
  location?: string;
  alertTime?: string;
  departureTime?: string;
  expectedArrivalTime?: string;
  rideDate?: string;
  bookingDate?: string;
  seat?: string;
  pricePerPerson?: string;
}

interface UserRecord {
  id: string;
  accessCardNumber: string;
  name: string;
  mobileNumber: string;
  emailAddress: string;
  employeeNumber: string;
  gender: string;
}

interface CalendarDay {
  date: string;
  day: string;
  fullDate: string;
  isOff?: boolean;
}

// Helper function to generate calendar days
const generateCalendarDays = (
  startDate: Date,
  numDays: number = 14
): CalendarDay[] => {
  const days: CalendarDay[] = [];
  const dayNames = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  for (let i = 0; i < numDays; i++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + i);

    const dayName = dayNames[currentDate.getDay()];
    const isOff = dayName === "Sunday";

    days.push({
      date: `${currentDate.getDate().toString().padStart(2, "0")}/${(currentDate.getMonth() + 1).toString().padStart(2, "0")}/${currentDate.getFullYear().toString().slice(-2)}`,
      day: dayName,
      fullDate: `${currentDate.getDate()}/${currentDate.getMonth() + 1}/${currentDate.getFullYear()}`,
      isOff,
    });
  }

  return days;
};

// Helper function to format time from API
const formatTime = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

// Helper function to format date from API
const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

// Helper function to get car image based on color
const getCarImageByColor = (colour: string) => {
  const colorLower = colour.toLowerCase();
  if (colorLower.includes("white") || colorLower.includes("beige")) {
    return carBeigeImage;
  } else if (colorLower.includes("black")) {
    return carBlackImage;
  } else if (colorLower.includes("red")) {
    return carRedImage;
  }
  return carGrayImage; // Default
};

export const CarpoolDashboard = () => {
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [ridesData, setRidesData] = useState<RideRecord[]>([]);
  const [usersData, setUsersData] = useState<UserRecord[]>([]);
  const [pendingKYCData, setPendingKYCData] = useState<UserRecord[]>([]);
  const [selectedReportStatus, setSelectedReportStatus] = useState<{
    [key: string]: string;
  }>({});
  const [selectedRides, setSelectedRides] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [activeReportTab, setActiveReportTab] =
    useState<string>("Under Review");
  const itemsPerPage = 10;

  // Calendar states. No date is selected on landing (all rides are shown).
  const [calendarDates, setCalendarDates] = useState<CalendarDay[]>([]);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>("");
  const [selectedCalendarDateForApi, setSelectedCalendarDateForApi] =
    useState<string>("");
  const [calendarMonth, setCalendarMonth] = useState<string>("");
  const [calendarYear, setCalendarYear] = useState<number>(0);
  // Month-wise rides cached per "YYYY-M" so a month is requested only once
  const [monthWiseCache, setMonthWiseCache] = useState<
    Record<string, MonthWiseDate[]>
  >({});
  const [monthWiseLoading, setMonthWiseLoading] = useState(false);
  // Bumped to force a fresh all_rides request (e.g. "Total Rides" clicked)
  const [allRidesRefresh, setAllRidesRefresh] = useState(0);
  const isDateSelected = selectedCalendarDateForApi !== "";
  // "YYYY-M" of the month being browsed via the calendar arrows ("" = not browsing)
  const [monthViewKey, setMonthViewKey] = useState("");
  const isMonthView = monthViewKey !== "";

  // API state management for all_rides
  const [apiData, setApiData] = useState<any>(null);
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // API state management for today's rides
  const [todaysRidesData, setTodaysRidesData] = useState<any>(null);
  const [todaysRidesLoading, setTodaysRidesLoading] = useState(true);
  const [todaysRidesError, setTodaysRidesError] = useState<string | null>(null);

  // API state management for upcoming rides
  const [upcomingRidesData, setUpcomingRidesData] = useState<any>(null);
  const [upcomingRidesLoading, setUpcomingRidesLoading] = useState(true);
  const [upcomingRidesError, setUpcomingRidesError] = useState<string | null>(
    null
  );

  // API state management for active now rides
  const [activeNowRidesData, setActiveNowRidesData] = useState<any>(null);
  const [activeNowRidesLoading, setActiveNowRidesLoading] = useState(true);
  const [activeNowRidesError, setActiveNowRidesError] = useState<string | null>(
    null
  );

  const baseUrl = localStorage.getItem("baseUrl");
  const token = localStorage.getItem("token");

  // Helper function to get today's date range
  const getTodayDateRange = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    const startTime = `${year}-${month}-${day}T00:00:00`;
    const endTime = `${year}-${month}-${day}T23:59:59`;

    return { startTime, endTime };
  };

  // Helper function to get upcoming rides date range (from tomorrow onwards)
  const getUpcomingDateRange = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const year = tomorrow.getFullYear();
    const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
    const day = String(tomorrow.getDate()).padStart(2, "0");

    const startTime = `${year}-${month}-${day}T00:00:00`;

    return { startTime };
  };

  // Fetch today's rides from API
  useEffect(() => {
    const fetchTodaysRides = async () => {
      console.log("=== Today's Rides API Debug ===");
      console.log("baseUrl:", baseUrl);
      console.log("token:", token ? `${token.substring(0, 20)}...` : "null");

      if (!baseUrl || !token) {
        console.warn(
          "⚠️ Today's Rides API call skipped - Missing required values:"
        );
        console.warn("- baseUrl:", baseUrl ? "✓" : "✗");
        console.warn("- token:", token ? "✓" : "✗");
        setTodaysRidesLoading(false);
        return;
      }

      setTodaysRidesLoading(true);
      setTodaysRidesError(null);

      try {
        const { startTime, endTime } = getTodayDateRange();
        console.log("Date range:", { startTime, endTime });

        const url = `https://${baseUrl}/rides/all_rides.json`;
        console.log("✓ Making Today's Rides API call to:", url);

        const response = await axios.get(url, {
          headers: { Authorization: `Bearer ${token}` },
          params: {
            "q[start_time_gteq]": startTime,
            "q[start_time_lteq]": endTime,
          },
        });

        console.log("✓ Today's Rides API Response:", response.data);
        setTodaysRidesData(response.data);
      } catch (err: any) {
        console.error("✗ Error fetching today's rides:", err);
        console.error("✗ Error response:", err.response?.data);
        setTodaysRidesError(err.response?.data?.error || err.message);
      } finally {
        setTodaysRidesLoading(false);
      }
    };

    fetchTodaysRides();
  }, [baseUrl, token]);

  // Fetch upcoming rides from API
  useEffect(() => {
    const fetchUpcomingRides = async () => {
      console.log("=== Upcoming Rides API Debug ===");
      console.log("baseUrl:", baseUrl);
      console.log("token:", token ? `${token.substring(0, 20)}...` : "null");

      if (!baseUrl || !token) {
        console.warn(
          "⚠️ Upcoming Rides API call skipped - Missing required values:"
        );
        console.warn("- baseUrl:", baseUrl ? "✓" : "✗");
        console.warn("- token:", token ? "✓" : "✗");
        setUpcomingRidesLoading(false);
        return;
      }

      setUpcomingRidesLoading(true);
      setUpcomingRidesError(null);

      try {
        const { startTime } = getUpcomingDateRange();
        console.log("Upcoming rides start time:", startTime);

        const url = `https://${baseUrl}/rides/all_rides.json`;
        console.log("✓ Making Upcoming Rides API call to:", url);

        const response = await axios.get(url, {
          headers: { Authorization: `Bearer ${token}` },
          params: {
            "q[start_time_gteq]": startTime,
          },
        });

        console.log("✓ Upcoming Rides API Response:", response.data);
        setUpcomingRidesData(response.data);
      } catch (err: any) {
        console.error("✗ Error fetching upcoming rides:", err);
        console.error("✗ Error response:", err.response?.data);
        setUpcomingRidesError(err.response?.data?.error || err.message);
      } finally {
        setUpcomingRidesLoading(false);
      }
    };

    fetchUpcomingRides();
  }, [baseUrl, token]);

  // Fetch active now rides from API
  useEffect(() => {
    const fetchActiveNowRides = async () => {
      console.log("=== Active Now Rides API Debug ===");
      console.log("baseUrl:", baseUrl);
      console.log("token:", token ? `${token.substring(0, 20)}...` : "null");

      if (!baseUrl || !token) {
        console.warn(
          "⚠️ Active Now Rides API call skipped - Missing required values:"
        );
        console.warn("- baseUrl:", baseUrl ? "✓" : "✗");
        console.warn("- token:", token ? "✓" : "✗");
        setActiveNowRidesLoading(false);
        return;
      }

      setActiveNowRidesLoading(true);
      setActiveNowRidesError(null);

      try {
        const url = `https://${baseUrl}/rides/all_rides.json`;
        console.log("✓ Making Active Now Rides API call to:", url);
        console.log("Filter: status=started");

        const response = await axios.get(url, {
          headers: { Authorization: `Bearer ${token}` },
          params: {
            "q[status_eq]": "started",
          },
        });

        console.log("✓ Active Now Rides API Response:", response.data);
        setActiveNowRidesData(response.data);
      } catch (err: any) {
        console.error("✗ Error fetching active now rides:", err);
        console.error("✗ Error response:", err.response?.data);
        setActiveNowRidesError(err.response?.data?.error || err.message);
      } finally {
        setActiveNowRidesLoading(false);
      }
    };

    fetchActiveNowRides();
  }, [baseUrl, token]);

  // The default / "Total Rides" table is paged by the server (page + per_page).
  // Other ride views page client-side over their own lists, so all_rides stays
  // on page 1 for them.
  const isServerPagedView =
    !isDateSelected &&
    !isMonthView &&
    (activeView === "" || activeView === "total");
  const apiPage = isServerPagedView ? currentPage : 1;

  // Fetch all rides from API
  useEffect(() => {
    const fetchAllRides = async () => {
      if (!baseUrl || !token) {
        setApiLoading(false);
        return;
      }

      setApiLoading(true);
      setApiError(null);

      try {
        const response = await axios.get(
          `https://${baseUrl}/rides/all_rides.json`,
          {
            headers: { Authorization: `Bearer ${token}` },
            params: { page: apiPage, per_page: itemsPerPage },
          }
        );
        setApiData(response.data);
        console.log("All Rides API Response:", response.data);
      } catch (err: any) {
        setApiError(err.response?.data?.error || err.message);
        console.error("Error fetching all rides:", err);
      } finally {
        setApiLoading(false);
      }
    };

    fetchAllRides();
  }, [baseUrl, token, apiPage, allRidesRefresh]);

  // Create status cards from API data (useMemo to update when apiData, todaysRidesData, upcomingRidesData, or activeNowRidesData changes)
  const statusCards = useMemo(
    () => [
      {
        title: "Today's Rides",
        count: todaysRidesData?.rides?.length || 0,
        icon: Car,
        status: "today",
      },
      {
        title: "Total Rides",
        count: apiData?.rotal_rides || 0, // Note: API has typo "rotal" instead of "total"
        icon: Car,
        status: "total",
      },
      {
        title: "Total Users",
        count: apiData?.total_users || 0,
        icon: Users,
        status: "users",
      },
      {
        title: "Upcoming Rides",
        count: upcomingRidesData?.rides?.length || 0,
        icon: Calendar,
        status: "upcoming",
      },
      // {
      //   title: "Active Now",
      //   count: activeNowRidesData?.rides?.length || 0,
      //   icon: MapPin,
      //   status: "active",
      // },
      // {
      //   title: "Active Report's",
      //   count: apiData?.active_reports || 0,
      //   icon: AlertCircle,
      //   status: "reports",
      // },
      // {
      //   title: "Active SOS",
      //   count: apiData?.active_sos || 0,
      //   icon: AlertCircle,
      //   status: "sos",
      // },
    ],
    [apiData, todaysRidesData, upcomingRidesData, activeNowRidesData]
  );

  const datesContainerRef = useRef<HTMLDivElement | null>(null);
  const dateRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const fetchMonthWiseRidesData = useCallback(
    async (month: number, year: number) => {
      setMonthWiseLoading(true);
      try {
        const token = localStorage.getItem("token");
        const baseUrl =
          localStorage.getItem("baseUrl") || "pulse-api.lockated.com";
        const protocol = baseUrl.startsWith("http") ? "" : "https://";
        const selectedSiteId = localStorage.getItem("selectedSiteId") || "1";

        const response = await axios.get(
          `${protocol}${baseUrl}/rides/monthwise_rides.json`,
          {
            params: {
              month: month,
              year: year,
              pms_site_id: selectedSiteId,
            },
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );
        setMonthWiseCache((prev) => ({
          ...prev,
          [`${year}-${month}`]: response.data?.dates || [],
        }));
      } catch (error) {
        console.error("Failed to fetch month-wise rides:", error);
      } finally {
        setMonthWiseLoading(false);
      }
    },
    []
  );

  // Initialize calendar dates
  useEffect(() => {
    const today = new Date();
    const initialMonth = today.toLocaleString("default", { month: "long" });
    const initialYear = today.getFullYear();

    setCalendarMonth(initialMonth);
    setCalendarYear(initialYear);

    const fetchUserRides = async () => {
      try {
        const token = localStorage.getItem("token");
        const baseUrl =
          localStorage.getItem("baseUrl") || "pulse-api.lockated.com";
        const protocol = baseUrl.startsWith("http") ? "" : "https://";

        // console.log("User Ride Requests:", response.data);
      } catch (error) {
        console.error("Failed to fetch user ride requests:", error);
      }
    };

    const fetchDriverRideRequests = async () => {
      try {
        const token = localStorage.getItem("token");
        const baseUrl =
          localStorage.getItem("baseUrl") || "pulse-api.lockated.com";
        const protocol = baseUrl.startsWith("http") ? "" : "https://";

        const response = await axios.get(
          `${protocol}${baseUrl}/ride_requests.json`,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );
        // console.log("Driver Ride Requests:", response.data);
      } catch (error) {
        console.error("Failed to fetch driver ride requests:", error);
      }
    };

    fetchUserRides();
    fetchDriverRideRequests();
  }, []);

  // Fetch calendar data function
  const fetchCalendarData = useCallback(async () => {
    try {
      const monthIndex = new Date(
        `${calendarMonth} 1, ${calendarYear}`
      ).getMonth();
      const daysInMonth = new Date(calendarYear, monthIndex + 1, 0).getDate();
      const generatedDates = Array.from({ length: daysInMonth }, (_, i) => {
        const dateObj = new Date(calendarYear, monthIndex, i + 1);
        const dayName = dateObj.toLocaleDateString("en-US", {
          weekday: "short",
        });
        const isOff = dayName === "Sun";
        const formattedDate = dateObj.toLocaleDateString("en-GB");
        const yyyy = dateObj.getFullYear();
        const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
        const dd = String(dateObj.getDate()).padStart(2, "0");
        const fullDate = `${yyyy}-${mm}-${dd}`;
        return { date: formattedDate, day: dayName, isOff, fullDate };
      });

      setCalendarDates(generatedDates);
    } catch (error) {
      console.error("Error fetching calendar data:", error);
    }
  }, [calendarMonth, calendarYear]);

  // Month navigation logic
  const handleMonthChange = (direction: "next" | "prev") => {
    const date = new Date(`${calendarMonth} 1, ${calendarYear}`);
    date.setMonth(date.getMonth() + (direction === "next" ? 1 : -1));
    const newMonth = date.toLocaleString("default", { month: "long" });
    const newYear = date.getFullYear();
    setCalendarMonth(newMonth);
    setCalendarYear(newYear);

    // Load (always refresh) the new month's rides and show them
    const monthNumber = date.getMonth() + 1;
    setMonthViewKey(`${newYear}-${monthNumber}`);
    setSelectedCalendarDate("");
    setSelectedCalendarDateForApi("");
    setActiveView("");
    setCurrentPage(1);
    fetchMonthWiseRidesData(monthNumber, newYear);
  };

  // Map API rides data to RideRecord format
  const mapApiRides = useMemo(() => {
    if (!apiData?.rides || !Array.isArray(apiData.rides)) {
      return [];
    }

    return apiData.rides.map((ride: any) => ({
      id: String(ride.id),
      driver: ride.driver?.name || "N/A",
      registrationNumber: ride.vehicle?.registration_number || "N/A",
      passengers:
        ride.passengers && ride.passengers.length > 0
          ? ride.passengers.map((p: any) => p.name).join(", ")
          : `${ride.available_seats} seats available`,
      leavingFrom: ride.start_location || "N/A",
      destination: ride.end_location || "N/A",
      carImage: ride.vehicle?.colour
        ? getCarImageByColor(ride.vehicle.colour)
        : carGrayImage,
      status: ride.status || "scheduled",
      departureTime: formatTime(ride.start_time),
      rideDate: formatDate(ride.start_time),
      price: `₹${ride.price?.toFixed(0) || "0"}`,
    }));
  }, [apiData]);

  // Map today's rides API data to RideRecord format
  const mapTodaysRides = useMemo(() => {
    if (!todaysRidesData?.rides || !Array.isArray(todaysRidesData.rides)) {
      return [];
    }

    return todaysRidesData.rides.map((ride: any) => ({
      id: String(ride.id),
      driver: ride.driver?.name || "N/A",
      registrationNumber: ride.vehicle?.registration_number || "N/A",
      passengers:
        ride.passengers && ride.passengers.length > 0
          ? ride.passengers.map((p: any) => p.name).join(", ")
          : `${ride.available_seats} seats available`,
      leavingFrom: ride.start_location || "N/A",
      destination: ride.end_location || "N/A",
      carImage: ride.vehicle?.colour
        ? getCarImageByColor(ride.vehicle.colour)
        : carGrayImage,
      status: ride.status || "scheduled",
      departureTime: formatTime(ride.start_time),
      rideDate: formatDate(ride.start_time),
      price: `₹${ride.price?.toFixed(0) || "0"}`,
    }));
  }, [todaysRidesData]);

  // Map upcoming rides API data to RideRecord format
  const mapUpcomingRides = useMemo(() => {
    if (!upcomingRidesData?.rides || !Array.isArray(upcomingRidesData.rides)) {
      return [];
    }

    return upcomingRidesData.rides.map((ride: any) => ({
      id: String(ride.id),
      driver: ride.driver?.name || "N/A",
      registrationNumber: ride.vehicle?.registration_number || "N/A",
      passengers:
        ride.passengers && ride.passengers.length > 0
          ? ride.passengers.map((p: any) => p.name).join(", ")
          : `${ride.available_seats} seats available`,
      leavingFrom: ride.start_location || "N/A",
      destination: ride.end_location || "N/A",
      carImage: ride.vehicle?.colour
        ? getCarImageByColor(ride.vehicle.colour)
        : carGrayImage,
      status: ride.status || "scheduled",
      departureTime: formatTime(ride.start_time),
      rideDate: formatDate(ride.start_time),
      price: `₹${ride.price?.toFixed(0) || "0"}`,
    }));
  }, [upcomingRidesData]);

  // Map active now rides API data to RideRecord format
  const mapActiveNowRides = useMemo(() => {
    if (
      !activeNowRidesData?.rides ||
      !Array.isArray(activeNowRidesData.rides)
    ) {
      return [];
    }

    return activeNowRidesData.rides.map((ride: any) => ({
      id: String(ride.id),
      driver: ride.driver?.name || "N/A",
      registrationNumber: ride.vehicle?.registration_number || "N/A",
      passengers:
        ride.passengers && ride.passengers.length > 0
          ? ride.passengers.map((p: any) => p.name).join(", ")
          : `${ride.available_seats} seats available`,
      leavingFrom: ride.start_location || "N/A",
      destination: ride.end_location || "N/A",
      carImage: ride.vehicle?.colour
        ? getCarImageByColor(ride.vehicle.colour)
        : carGrayImage,
      status: ride.status || "started",
      departureTime: formatTime(ride.start_time),
      rideDate: formatDate(ride.start_time),
      price: `₹${ride.price?.toFixed(0) || "0"}`,
    }));
  }, [activeNowRidesData]);

  // Month key for the selected date, e.g. "2026-1"
  const selectedMonthKey = useMemo(() => {
    if (!selectedCalendarDateForApi) return "";
    const [y, m] = selectedCalendarDateForApi.split("-");
    return `${Number(y)}-${Number(m)}`;
  }, [selectedCalendarDateForApi]);

  // Selecting a date loads that month's rides (once per month)
  useEffect(() => {
    if (!selectedMonthKey || monthWiseCache[selectedMonthKey]) return;
    const [y, m] = selectedMonthKey.split("-").map(Number);
    fetchMonthWiseRidesData(m, y);
  }, [selectedMonthKey, monthWiseCache, fetchMonthWiseRidesData]);

  // Month-wise ride -> table RideRecord
  const mapMonthWiseRide = (ride: any) => ({
    id: String(ride.id),
    driver: ride.driver?.name || "N/A",
    registrationNumber: ride.vehicle?.registration_number || "N/A",
    passengers:
      ride.passengers && ride.passengers.length > 0
        ? ride.passengers.map((p: any) => p.name).join(", ")
        : `${ride.available_seats} seats available`,
    leavingFrom: ride.start_location || "N/A",
    destination: ride.end_location || "N/A",
    carImage: ride.vehicle?.colour
      ? getCarImageByColor(ride.vehicle.colour)
      : carGrayImage,
    status: ride.status || "scheduled",
    departureTime: formatTime(ride.start_time),
    rideDate: formatDate(ride.start_time),
    price: `₹${ride.price?.toFixed(0) || "0"}`,
  });

  // All rides of the month being browsed, spread date-wise
  const mapMonthRides = useMemo(() => {
    if (!monthViewKey) return [];
    return (monthWiseCache[monthViewKey] || []).flatMap((d) =>
      (d.rides || []).map(mapMonthWiseRide)
    );
  }, [monthViewKey, monthWiseCache]);

  // Rides of the selected date, mapped to the table's RideRecord shape
  const mapSelectedDateRides = useMemo(() => {
    if (!selectedCalendarDateForApi) return [];
    const pad = (n: number | string) => String(n).padStart(2, "0");
    const normalize = (value: string) => {
      const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
      if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
      const dmy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/.exec(value);
      if (dmy) return `${dmy[3]}-${pad(dmy[2])}-${pad(dmy[1])}`;
      const d = new Date(value);
      return isNaN(d.getTime())
        ? value
        : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    };
    const entry = (monthWiseCache[selectedMonthKey] || []).find(
      (d) => normalize(d.date) === selectedCalendarDateForApi
    );
    return (entry?.rides || []).map(mapMonthWiseRide);
  }, [selectedCalendarDateForApi, selectedMonthKey, monthWiseCache]);

  useEffect(() => {
    // A selected calendar date shows that date's rides
    if (isDateSelected) {
      setRidesData(mapSelectedDateRides);
      return;
    }
    // Browsing a month (calendar arrows) shows that month's rides
    if (isMonthView) {
      setRidesData(mapMonthRides);
      return;
    }
    // Update rides data based on active view
    switch (activeView) {
      case "today":
        setRidesData(mapTodaysRides);
        break;
      case "total":
        setRidesData(mapApiRides);
        break;
      case "upcoming":
        setRidesData(mapUpcomingRides);
        break;
      case "active":
        setRidesData(mapActiveNowRides);
        break;
      case "reports":
        setRidesData([]);
        break;
      case "sos":
        setRidesData([]);
        break;
      case "completed":
        setRidesData([]);
        break;
      case "cancelled":
        setRidesData([]);
        break;
      default:
        setRidesData(mapApiRides);
    }
  }, [
    activeView,
    isDateSelected,
    mapSelectedDateRides,
    isMonthView,
    mapMonthRides,
    mapApiRides,
    mapTodaysRides,
    mapUpcomingRides,
    mapActiveNowRides,
  ]);

  // Fetch calendar data when month/year changes
  useEffect(() => {
    if (calendarMonth && calendarYear) {
      fetchCalendarData();
    }
  }, [calendarMonth, calendarYear, fetchCalendarData]);

  // Auto-scroll to selected date
  useEffect(() => {
    if (!datesContainerRef.current || !selectedCalendarDateForApi) return;

    const targetEl = dateRefs.current[selectedCalendarDateForApi];
    if (targetEl) {
      const container = datesContainerRef.current;
      const targetOffset = targetEl.offsetLeft - container.offsetLeft;
      const centerScroll =
        targetOffset - container.clientWidth / 2 + targetEl.clientWidth / 2;
      container.scrollTo({
        left: Math.max(centerScroll, 0),
        behavior: "smooth",
      });
    }
  }, [selectedCalendarDateForApi, calendarDates]);

  const handleStatusCardClick = (status: string) => {
    // Active Reports opens in its own page
    if (status === "reports") {
      navigate("/pulse/carpool/active-reports");
      return;
    }
    // Active SOS opens in its own page
    if (status === "sos") {
      navigate("/pulse/carpool/active-sos");
      return;
    }
    setCurrentPage(1);
    const hadDate = isDateSelected || isMonthView;
    setMonthViewKey("");
    setSelectedCalendarDate("");
    setSelectedCalendarDateForApi("");
    // Total Rides always reloads the full list
    if (status === "total") {
      setActiveView("total");
      setAllRidesRefresh((n) => n + 1);
      return;
    }
    // If clicking the same card, toggle it off (unless a date was just cleared)
    if (activeView === status && !hadDate) {
      setActiveView("");
    } else {
      setActiveView(status);
    }
  };

  const handleDateSelect = (dateInfo: CalendarDay) => {
    if (dateInfo.isOff) return;
    setSelectedCalendarDate(dateInfo.date);
    setSelectedCalendarDateForApi(dateInfo.fullDate);
    setActiveView("");
    setCurrentPage(1);
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  const handleFindRide = async () => {
    // Example parameters from request
    const params = new URLSearchParams({
      start_lat: "18.9696",
      start_long: "72.8193",
      end_lat: "18.5284",
      end_long: "73.8739",
      date: "26-01-2026",
      passengers: "2",
      gender: "male",
    });

    try {
      const token =
        localStorage.getItem("token") ||
        "F8jgP8cVc8fRUNdVzFeWF0ouaQiWcPYaajDFnEWXUKc"; // Fallback to provided token for testing if local is missing
      const baseUrl =
        localStorage.getItem("baseUrl") || "pulse-api.lockated.com";
      const protocol = baseUrl.startsWith("http") ? "" : "https://";

      const response = await fetch(
        `${protocol}${baseUrl}/rides/search.json?${params.toString()}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await response.json();
      // console.log("Find Ride Results:", data);
    } catch (error) {
      console.error("Error finding rides:", error);
    }
  };

  const handlePageChange = (page: number) => {
    if (page !== currentPage && page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handleTrackNow = (rideId?: string) => {
    navigate("/pulse/carpool/tracking", { state: { rideId } });
  };

  const handleStatusChange = (reportId: string, newStatus: string) => {
    setSelectedReportStatus((prev) => ({
      ...prev,
      [reportId]: newStatus,
    }));
  };

  const filteredRides = ridesData.filter((ride) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      ride.driver?.toLowerCase().includes(searchLower) ||
      ride.registrationNumber.toLowerCase().includes(searchLower) ||
      ride.passengers?.toLowerCase().includes(searchLower) ||
      ride.reportedBy?.toLowerCase().includes(searchLower)
    );
  });

  // Server-paged views already hold just the current page; others slice locally
  const serverTotal = apiData?.rotal_rides ?? apiData?.total_rides; // API typo: "rotal"
  const totalCount =
    isServerPagedView && typeof serverTotal === "number"
      ? serverTotal
      : filteredRides.length;
  const totalPages = Math.ceil(totalCount / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentRides = isServerPagedView
    ? filteredRides
    : filteredRides.slice(startIndex, endIndex);

  const getViewTitle = () => {
    switch (activeView) {
      case "today":
        return "Today's Rides";
      case "total":
        return "All Rides";
      case "upcoming":
        return "Upcoming Rides";
      case "active":
        return "Active Now";
      case "reports":
        return "Active Reports";
      case "sos":
        return "Active SOS";
      case "kyc":
        return "Pending KYC";
      case "users":
        return "All Users";
      case "tracking":
        return "Live Tracking";
      default:
        return "Carpool";
    }
  };

  // Smart pagination rendering function
  const renderPaginationItems = () => {
    const items = [];
    const showEllipsis = totalPages > 7;

    if (showEllipsis) {
      // Always show first page
      items.push(
        <PaginationItem key={1}>
          <PaginationLink
            className="cursor-pointer"
            onClick={() => handlePageChange(1)}
            isActive={currentPage === 1}
          >
            1
          </PaginationLink>
        </PaginationItem>
      );

      // Show pages 2, 3, 4 if currentPage is 1, 2, or 3
      if (currentPage <= 3) {
        for (let i = 2; i <= 4 && i < totalPages; i++) {
          items.push(
            <PaginationItem key={i}>
              <PaginationLink
                className="cursor-pointer"
                onClick={() => handlePageChange(i)}
                isActive={currentPage === i}
              >
                {i}
              </PaginationLink>
            </PaginationItem>
          );
        }
        if (totalPages > 5) {
          items.push(
            <PaginationItem key="ellipsis1">
              <PaginationEllipsis />
            </PaginationItem>
          );
        }
      } else if (currentPage >= totalPages - 2) {
        // Show ellipsis before last 4 pages
        items.push(
          <PaginationItem key="ellipsis1">
            <PaginationEllipsis />
          </PaginationItem>
        );
        for (let i = totalPages - 3; i < totalPages; i++) {
          if (i > 1) {
            items.push(
              <PaginationItem key={i}>
                <PaginationLink
                  className="cursor-pointer"
                  onClick={() => handlePageChange(i)}
                  isActive={currentPage === i}
                >
                  {i}
                </PaginationLink>
              </PaginationItem>
            );
          }
        }
      } else {
        // Show ellipsis, currentPage-1, currentPage, currentPage+1, ellipsis
        items.push(
          <PaginationItem key="ellipsis1">
            <PaginationEllipsis />
          </PaginationItem>
        );
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          items.push(
            <PaginationItem key={i}>
              <PaginationLink
                className="cursor-pointer"
                onClick={() => handlePageChange(i)}
                isActive={currentPage === i}
              >
                {i}
              </PaginationLink>
            </PaginationItem>
          );
        }
        items.push(
          <PaginationItem key="ellipsis2">
            <PaginationEllipsis />
          </PaginationItem>
        );
      }

      // Always show last page if more than 1 page
      if (totalPages > 1) {
        items.push(
          <PaginationItem key={totalPages}>
            <PaginationLink
              className="cursor-pointer"
              onClick={() => handlePageChange(totalPages)}
              isActive={currentPage === totalPages}
            >
              {totalPages}
            </PaginationLink>
          </PaginationItem>
        );
      }
    } else {
      // Show all pages if less than or equal to 7
      for (let i = 1; i <= totalPages; i++) {
        items.push(
          <PaginationItem key={i}>
            <PaginationLink
              className="cursor-pointer"
              onClick={() => handlePageChange(i)}
              isActive={currentPage === i}
            >
              {i}
            </PaginationLink>
          </PaginationItem>
        );
      }
    }

    return items;
  };

  return (
    <div className="p-2 sm:p-4 lg:p-6 max-w-full overflow-x-hidden">
      {/* Status Cards - Always visible */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
        {statusCards.map((card, index) => (
          <div
            key={index}
            className={`bg-[#F6F4EE] p-6 rounded-lg shadow-[0px_1px_8px_rgba(45,45,45,0.05)] flex items-center gap-4 cursor-pointer hover:shadow-lg transition-all ${
              activeView === card.status
                ? "ring-2 ring-[#C72030] shadow-lg"
                : ""
            }`}
            onClick={() => handleStatusCardClick(card.status)}
          >
            <div className="w-14 h-14 bg-[#C4B89D54] flex items-center justify-center">
              <card.icon className="w-6 h-6 text-[#C72030]" />
            </div>
            <div>
              <div className="text-2xl font-semibold text-[#1A1A1A]">
                {card.count.toLocaleString()}
              </div>
              <div className="text-sm font-medium text-[#1A1A1A]">
                {card.title}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Calendar Dates Filter - Always visible */}
      <div className="flex flex-col mb-6">
        <div
          ref={datesContainerRef}
          className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100"
        >
          <div className="min-w-fit flex bg-[#efe9dd] border border-[#c9c2b8] h-[40px] items-center">
            {/* Month Section */}
            <div className="w-36 flex-shrink-0 bg-[#efe9dd] border-r border-[#c9c2b8] px-3 py-0.5 sticky left-0 z-10">
              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 hover:bg-transparent"
                  onClick={() => handleMonthChange("prev")}
                >
                  <ChevronLeft className="w-4 h-4 text-black" />
                </Button>

                <div className="text-[#C72030] font-semibold text-sm">
                  {calendarMonth}
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 hover:bg-transparent"
                  onClick={() => handleMonthChange("next")}
                >
                  <ChevronRight className="w-4 h-4 text-black" />
                </Button>
              </div>
            </div>

            {/* Dates */}
            <div className="flex">
              {calendarDates.map((dateInfo, idx) => (
                <div
                  key={idx}
                  ref={(el) => {
                    if (el && dateInfo.fullDate) {
                      dateRefs.current[dateInfo.fullDate] = el;
                    }
                  }}
                  onClick={() => handleDateSelect(dateInfo)}
                  className={`border-r border-[#c9c2b8] w-[115px] px-1 py-0.5 text-center cursor-pointer transition-all
            ${
              selectedCalendarDate === dateInfo.date
                ? "bg-[#f5f1ea] border-b-2 border-b-[#C72030]"
                : dateInfo.isOff
                  ? "bg-[#e6e6e6] text-gray-500 cursor-not-allowed"
                  : "bg-[#efe9dd] hover:bg-[#f5f1ea]"
            }`}
                >
                  <div className="text-xs font-medium">{dateInfo.date}</div>

                  <div className="text-[11px] font-semibold leading-none">
                    {new Date(dateInfo.fullDate).toLocaleDateString("en-US", {
                      weekday: "long",
                    })}
                    {dateInfo.isOff && (
                      <span className="block text-[11px] text-gray-500">
                        OFF
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Data Section Title - Show when a view is active */}
      {activeView !== "" && (
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-gray-900">
            {getViewTitle()}
          </h2>
        </div>
      )}

      {/* Table Views */}
      {(activeView === "" ||
        activeView === "today" ||
        activeView === "total") && (
        <>
          <EnhancedTaskTable
            data={currentRides}
            columns={[
              {
                key: "actions",
                label: "Action",
                sortable: false,
                hideable: false,
                draggable: false,
              },
              {
                key: "carImage",
                label: "Car Image",
                sortable: false,
                hideable: true,
                draggable: true,
              },
              {
                key: "driver",
                label: "Driver",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "registrationNumber",
                label: "Registration Number",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "passengers",
                label: "Passenger's",
                sortable: false,
                hideable: true,
                draggable: true,
              },
              {
                key: "leavingFrom",
                label: "Leaving from",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "destination",
                label: "Destination",
                sortable: true,
                hideable: true,
                draggable: true,
              },
            ]}
            renderRow={(ride) => ({
              actions: (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/pulse/carpool/ride-detail?id=${ride.id}`);
                  }}
                >
                  <Eye className="h-4 w-4" />
                </Button>
              ),
              carImage: (
                <img
                  src={ride.carImage}
                  alt="Car"
                  className="w-10 h-auto object-contain"
                />
              ),
              driver: ride.driver,
              registrationNumber: ride.registrationNumber,
              passengers: (
                <div className="max-w-[200px]">{ride.passengers}</div>
              ),
              leavingFrom: ride.leavingFrom,
              destination: ride.destination,
            })}
            enableSearch={true}
            enableSelection={false}
            selectable={false}
            enableExport={true}
            hideTableSearch={false}
            storageKey="carpool-rides-table"
            searchTerm={searchQuery}
            onSearchChange={handleSearch}
            loading={monthWiseLoading || (isServerPagedView && apiLoading)}
            emptyMessage="No rides found"
            searchPlaceholder="Search rides..."
            exportFileName="carpool-rides"
          />
        </>
      )}

      {/* Upcoming Rides View with Different Columns */}
      {activeView === "upcoming" && (
        <>
          <EnhancedTaskTable
            data={currentRides}
            columns={[
              {
                key: "destination",
                label: "Destination",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "departureTime",
                label: "Departure Time",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "expectedArrivalTime",
                label: "Expected Arrival time",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "rideDate",
                label: "Ride Date",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "bookingDate",
                label: "Booking Date",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "seat",
                label: "Seat",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "pricePerPerson",
                label: "Price Per Person",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "status",
                label: "Status",
                sortable: true,
                hideable: true,
                draggable: true,
              },
            ]}
            renderRow={(ride) => ({
              destination: ride.destination,
              departureTime: ride.departureTime,
              expectedArrivalTime: ride.expectedArrivalTime,
              rideDate: ride.rideDate,
              bookingDate: ride.bookingDate,
              seat: ride.seat,
              pricePerPerson: ride.pricePerPerson,
              status: (
                <Badge
                  variant="secondary"
                  className={
                    ride.status === "Active"
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-700"
                  }
                >
                  {ride.status}
                </Badge>
              ),
            })}
            enableSearch={true}
            hideColumnsButton={true}
            enableSelection={false}
            hideTableExport={true}
            selectable={false}
            enableExport={true}
            hideTableSearch={true}
            storageKey="carpool-upcoming-rides-table"
            searchTerm={searchQuery}
            onSearchChange={handleSearch}
            emptyMessage="No upcoming rides found"
            searchPlaceholder="Search rides..."
            exportFileName="carpool-upcoming-rides"
          />
        </>
      )}

      {/* Active Now View */}
      {activeView === "active" && (
        <div className="space-y-4">
          <EnhancedTaskTable
            data={currentRides}
            columns={[
              {
                key: "actions",
                label: "Action",
                sortable: false,
                hideable: false,
                draggable: false,
              },
              {
                key: "carImage",
                label: "Car Image",
                sortable: false,
                hideable: true,
                draggable: true,
              },
              {
                key: "driver",
                label: "Driver",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "registrationNumber",
                label: "Registration Number",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "passengers",
                label: "Passenger's",
                sortable: false,
                hideable: true,
                draggable: true,
              },
              {
                key: "leavingFrom",
                label: "Leaving from",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "destination",
                label: "Destination",
                sortable: true,
                hideable: true,
                draggable: true,
              },
            ]}
            renderRow={(ride) => ({
              actions: (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/pulse/carpool/ride-detail?id=${ride.id}`);
                  }}
                >
                  <Eye className="h-4 w-4" />
                </Button>
              ),
              carImage: (
                <img
                  src={ride.carImage}
                  alt="Car"
                  className="w-10 h-auto object-contain"
                />
              ),
              driver: ride.driver,
              registrationNumber: ride.registrationNumber,
              passengers: (
                <div className="max-w-[200px]">{ride.passengers}</div>
              ),
              leavingFrom: ride.leavingFrom,
              destination: ride.destination,
            })}
            enableSearch={true}
            enableSelection={false}
            hideColumnsButton={true}
            selectable={false}
            enableExport={false}
            hideTableSearch={true}
            storageKey="carpool-active-rides-table"
            emptyMessage="No active rides"
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              className="bg-[#DC143C] hover:bg-[#B22222] text-white"
              onClick={() => handleTrackNow("all")}
            >
              Track Now
            </Button>
          </div>
        </div>
      )}

      {/* Active Reports View */}
      {activeView === "reports" && (
        <Tabs
          value={activeReportTab}
          onValueChange={setActiveReportTab}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-4 mb-6 bg-white border">
            <TabsTrigger
              value="Under Review"
              className="data-[state=active]:bg-[#EDEAE3] data-[state=active]:text-[#C72030] data-[state=inactive]:bg-white data-[state=inactive]:text-black border-none"
            >
              Under Review
            </TabsTrigger>
            <TabsTrigger
              value="Action in Progress"
              className="data-[state=active]:bg-[#EDEAE3] data-[state=active]:text-[#C72030] data-[state=inactive]:bg-white data-[state=inactive]:text-black border-none"
            >
              Action in Progress
            </TabsTrigger>
            <TabsTrigger
              value="Resolved"
              className="data-[state=active]:bg-[#EDEAE3] data-[state=active]:text-[#C72030] data-[state=inactive]:bg-white data-[state=inactive]:text-black border-none"
            >
              Resolved
            </TabsTrigger>
            <TabsTrigger
              value="Closed"
              className="data-[state=active]:bg-[#EDEAE3] data-[state=active]:text-[#C72030] data-[state=inactive]:bg-white data-[state=inactive]:text-black border-none"
            >
              Closed
            </TabsTrigger>
          </TabsList>

          <TabsContent value="Under Review">
            <EnhancedTaskTable
              data={currentRides}
              columns={[
                {
                  key: "actions",
                  label: "Action",
                  sortable: false,
                  hideable: false,
                  draggable: false,
                },
                {
                  key: "reportedBy",
                  label: "Reported by",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "reportedAgainst",
                  label: "Reported Against",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "issueDescription",
                  label: "Issue Description",
                  sortable: false,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "reportTime",
                  label: "Report Time",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "reportDate",
                  label: "Report Date",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "statusBadge",
                  label: "Status",
                  sortable: false,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "statusDropdown",
                  label: "Change Status",
                  sortable: false,
                  hideable: false,
                  draggable: false,
                },
              ]}
              renderRow={(report) => ({
                actions: (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/pulse/carpool/ride-detail?id=${report.id}`);
                    }}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                ),
                reportedBy: report.reportedBy,
                reportedAgainst: report.reportedAgainst,
                issueDescription: (
                  <div className="max-w-[250px]">{report.issueDescription}</div>
                ),
                reportTime: report.reportTime,
                reportDate: report.reportDate,
                statusBadge: (
                  <Badge variant="secondary" className="bg-gray-100">
                    Active
                  </Badge>
                ),
                statusDropdown: (
                  <div className="relative">
                    <select
                      value={selectedReportStatus[report.id] || report.status}
                      onChange={(e) =>
                        handleStatusChange(report.id, e.target.value)
                      }
                      className="appearance-none bg-white border border-gray-300 rounded-md px-3 py-1.5 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B4513] focus:border-transparent cursor-pointer"
                    >
                      <option value="Under Review">Under Review</option>
                      <option value="Action in Progress">
                        Action in Progress
                      </option>
                      <option value="Resolve">Resolve</option>
                      <option value="Closed">Closed</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                      <svg
                        className="fill-current h-4 w-4"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                      </svg>
                    </div>
                  </div>
                ),
              })}
              enableSearch={true}
              hideColumnsButton={true}
              enableSelection={false}
              hideTableExport={true}
              selectable={false}
              enableExport={true}
              hideTableSearch={true}
              storageKey="carpool-reports-table"
              emptyMessage="No reports found"
              exportFileName="carpool-reports"
            />
          </TabsContent>

          <TabsContent value="Action in Progress">
            <EnhancedTaskTable
              data={currentRides}
              columns={[
                {
                  key: "actions",
                  label: "Action",
                  sortable: false,
                  hideable: false,
                  draggable: false,
                },
                {
                  key: "reportedBy",
                  label: "Reported by",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "reportedAgainst",
                  label: "Reported Against",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "issueDescription",
                  label: "Issue Description",
                  sortable: false,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "reportTime",
                  label: "Report Time",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "reportDate",
                  label: "Report Date",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "statusBadge",
                  label: "Status",
                  sortable: false,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "statusDropdown",
                  label: "Change Status",
                  sortable: false,
                  hideable: false,
                  draggable: false,
                },
              ]}
              renderRow={(report) => ({
                actions: (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/pulse/carpool/ride-detail?id=${report.id}`);
                    }}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                ),
                reportedBy: report.reportedBy,
                reportedAgainst: report.reportedAgainst,
                issueDescription: (
                  <div className="max-w-[250px]">{report.issueDescription}</div>
                ),
                reportTime: report.reportTime,
                reportDate: report.reportDate,
                statusBadge: (
                  <Badge variant="secondary" className="bg-gray-100">
                    Active
                  </Badge>
                ),
                statusDropdown: (
                  <div className="relative">
                    <select
                      value={selectedReportStatus[report.id] || report.status}
                      onChange={(e) =>
                        handleStatusChange(report.id, e.target.value)
                      }
                      className="appearance-none bg-white border border-gray-300 rounded-md px-3 py-1.5 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B4513] focus:border-transparent cursor-pointer"
                    >
                      <option value="Under Review">Under Review</option>
                      <option value="Action in Progress">
                        Action in Progress
                      </option>
                      <option value="Resolve">Resolve</option>
                      <option value="Closed">Closed</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                      <svg
                        className="fill-current h-4 w-4"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                      </svg>
                    </div>
                  </div>
                ),
              })}
              enableSearch={true}
              hideColumnsButton={true}
              enableSelection={false}
              hideTableExport={true}
              selectable={false}
              enableExport={true}
              hideTableSearch={true}
              storageKey="carpool-reports-table"
              emptyMessage="No reports found"
              exportFileName="carpool-reports"
            />
          </TabsContent>

          <TabsContent value="Resolved">
            <EnhancedTaskTable
              data={currentRides}
              columns={[
                {
                  key: "actions",
                  label: "Action",
                  sortable: false,
                  hideable: false,
                  draggable: false,
                },
                {
                  key: "reportedBy",
                  label: "Reported by",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "reportedAgainst",
                  label: "Reported Against",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "issueDescription",
                  label: "Issue Description",
                  sortable: false,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "reportTime",
                  label: "Report Time",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "reportDate",
                  label: "Report Date",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "statusBadge",
                  label: "Status",
                  sortable: false,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "statusDropdown",
                  label: "Change Status",
                  sortable: false,
                  hideable: false,
                  draggable: false,
                },
              ]}
              renderRow={(report) => ({
                actions: (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/pulse/carpool/ride-detail?id=${report.id}`);
                    }}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                ),
                reportedBy: report.reportedBy,
                reportedAgainst: report.reportedAgainst,
                issueDescription: (
                  <div className="max-w-[250px]">{report.issueDescription}</div>
                ),
                reportTime: report.reportTime,
                reportDate: report.reportDate,
                statusBadge: (
                  <Badge variant="secondary" className="bg-gray-100">
                    Active
                  </Badge>
                ),
                statusDropdown: (
                  <div className="relative">
                    <select
                      value={selectedReportStatus[report.id] || report.status}
                      onChange={(e) =>
                        handleStatusChange(report.id, e.target.value)
                      }
                      className="appearance-none bg-white border border-gray-300 rounded-md px-3 py-1.5 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B4513] focus:border-transparent cursor-pointer"
                    >
                      <option value="Under Review">Under Review</option>
                      <option value="Action in Progress">
                        Action in Progress
                      </option>
                      <option value="Resolve">Resolve</option>
                      <option value="Closed">Closed</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                      <svg
                        className="fill-current h-4 w-4"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                      </svg>
                    </div>
                  </div>
                ),
              })}
              enableSearch={true}
              hideColumnsButton={true}
              enableSelection={false}
              hideTableExport={true}
              selectable={false}
              enableExport={true}
              hideTableSearch={true}
              storageKey="carpool-reports-table"
              emptyMessage="No reports found"
              exportFileName="carpool-reports"
            />
          </TabsContent>

          <TabsContent value="Closed">
            <EnhancedTaskTable
              data={currentRides}
              columns={[
                {
                  key: "actions",
                  label: "Action",
                  sortable: false,
                  hideable: false,
                  draggable: false,
                },
                {
                  key: "reportedBy",
                  label: "Reported by",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "reportedAgainst",
                  label: "Reported Against",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "issueDescription",
                  label: "Issue Description",
                  sortable: false,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "reportTime",
                  label: "Report Time",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "reportDate",
                  label: "Report Date",
                  sortable: true,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "statusBadge",
                  label: "Status",
                  sortable: false,
                  hideable: true,
                  draggable: true,
                },
                {
                  key: "statusDropdown",
                  label: "Change Status",
                  sortable: false,
                  hideable: false,
                  draggable: false,
                },
              ]}
              renderRow={(report) => ({
                actions: (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/pulse/carpool/ride-detail?id=${report.id}`);
                    }}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                ),
                reportedBy: report.reportedBy,
                reportedAgainst: report.reportedAgainst,
                issueDescription: (
                  <div className="max-w-[250px]">{report.issueDescription}</div>
                ),
                reportTime: report.reportTime,
                reportDate: report.reportDate,
                statusBadge: (
                  <Badge variant="secondary" className="bg-gray-100">
                    Active
                  </Badge>
                ),
                statusDropdown: (
                  <div className="relative">
                    <select
                      value={selectedReportStatus[report.id] || report.status}
                      onChange={(e) =>
                        handleStatusChange(report.id, e.target.value)
                      }
                      className="appearance-none bg-white border border-gray-300 rounded-md px-3 py-1.5 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B4513] focus:border-transparent cursor-pointer"
                    >
                      <option value="Under Review">Under Review</option>
                      <option value="Action in Progress">
                        Action in Progress
                      </option>
                      <option value="Resolve">Resolve</option>
                      <option value="Closed">Closed</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                      <svg
                        className="fill-current h-4 w-4"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                      </svg>
                    </div>
                  </div>
                ),
              })}
              enableSearch={true}
              hideColumnsButton={true}
              enableSelection={false}
              hideTableExport={true}
              selectable={false}
              enableExport={true}
              hideTableSearch={true}
              storageKey="carpool-reports-table"
              emptyMessage="No reports found"
              exportFileName="carpool-reports"
            />
          </TabsContent>
        </Tabs>
      )}

      {/* Active SOS View */}
      {activeView === "sos" && (
        <div className="space-y-4">
          <div className="mb-4">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[#DC143C]">
              <div className="h-2 w-2 rounded-full bg-[#DC143C]"></div>
              Active Alerts
            </div>
          </div>

          <div className="space-y-4">
            {currentRides.map((alert) => (
              <Card
                key={alert.id}
                className="border-2 border-[#F2C6C3] bg-[#FAF1F0]"
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-4">
                      <div className="bg-[#DC143C] p-3 rounded-lg">
                        <AlertCircle className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {alert.registrationNumber}
                          </h3>
                          <Badge className="bg-[#DC143C] text-white hover:bg-[#B22222]">
                            {alert.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-500">
                          {alert.alertTime}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6 mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Users className="h-4 w-4 text-gray-400" />
                        <p className="text-sm font-medium text-gray-500">
                          Reported By
                        </p>
                      </div>
                      <p className="text-sm text-gray-900 font-medium">
                        {alert.reportedBy}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Users className="h-4 w-4 text-gray-400" />
                        <p className="text-sm font-medium text-gray-500">
                          Contact
                        </p>
                      </div>
                      <p className="text-sm text-gray-900 font-medium">
                        {alert.reporterContact}
                      </p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="h-4 w-4 text-gray-400" />
                      <p className="text-sm font-medium text-gray-500">
                        Location
                      </p>
                    </div>
                    <p className="text-sm text-gray-900 font-medium">
                      {alert.location}
                    </p>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
                    <p className="text-sm text-gray-900">
                      {alert.issueDescription}
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      className="bg-[#DC143C] hover:bg-[#B22222] text-white"
                      onClick={() => handleTrackNow(alert.id)}
                    >
                      Track Now
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Total Users View */}
      {activeView === "users" && (
        <>
          <EnhancedTaskTable
            data={usersData}
            columns={[
              {
                key: "actions",
                label: "Action",
                sortable: false,
                hideable: false,
                draggable: false,
              },
              {
                key: "accessCardNumber",
                label: "Access card Number",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "name",
                label: "Name",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "mobileNumber",
                label: "Mobile Number",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "emailAddress",
                label: "Email Address",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "employeeNumber",
                label: "Employee Number",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "gender",
                label: "Gender",
                sortable: true,
                hideable: true,
                draggable: true,
              },
            ]}
            renderRow={(user) => ({
              actions: (
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <Eye className="h-4 w-4" />
                </Button>
              ),
              accessCardNumber: user.accessCardNumber,
              name: user.name,
              mobileNumber: user.mobileNumber,
              emailAddress: user.emailAddress,
              employeeNumber: user.employeeNumber,
              gender: user.gender,
            })}
            enableSearch={true}
            hideTableExport={true}
            enableSelection={false}
            hideColumnsButton={true}
            selectable={false}
            enableExport={true}
            hideTableSearch={true}
            storageKey="carpool-users-table"
            searchTerm={searchQuery}
            onSearchChange={handleSearch}
            emptyMessage="No users found"
            searchPlaceholder="Search users..."
            exportFileName="carpool-users"
          />
        </>
      )}

      {/* Pending KYC View */}
      {activeView === "kyc" && (
        <>
          <EnhancedTaskTable
            data={pendingKYCData}
            columns={[
              {
                key: "actions",
                label: "Action",
                sortable: false,
                hideable: false,
                draggable: false,
              },
              {
                key: "accessCardNumber",
                label: "Access card Number",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "name",
                label: "Name",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "mobileNumber",
                label: "Mobile Number",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "emailAddress",
                label: "Email Address",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "employeeNumber",
                label: "Employee Number",
                sortable: true,
                hideable: true,
                draggable: true,
              },
              {
                key: "gender",
                label: "Gender",
                sortable: true,
                hideable: true,
                draggable: true,
              },
            ]}
            renderRow={(user) => ({
              actions: (
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <Eye className="h-4 w-4" />
                </Button>
              ),
              accessCardNumber: user.accessCardNumber,
              name: user.name,
              mobileNumber: user.mobileNumber,
              emailAddress: user.emailAddress,
              employeeNumber: user.employeeNumber,
              gender: user.gender,
            })}
            enableSearch={true}
            hideColumnsButton={true}
            enableSelection={false}
            hideTableExport={true}
            selectable={false}
            enableExport={true}
            hideTableSearch={true}
            storageKey="carpool-pending-kyc-table"
            searchTerm={searchQuery}
            onSearchChange={handleSearch}
            emptyMessage="No pending KYC found"
            searchPlaceholder="Search pending KYC..."
            exportFileName="carpool-pending-kyc"
          />
        </>
      )}

      {/* Pagination - only for ride table views */}
      {activeView !== "sos" &&
        activeView !== "users" &&
        activeView !== "kyc" &&
        totalPages > 1 && (
          <>
            <div className="flex justify-center mt-6">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() =>
                        handlePageChange(Math.max(1, currentPage - 1))
                      }
                      className={
                        currentPage === 1
                          ? "pointer-events-none opacity-50"
                          : "cursor-pointer"
                      }
                    />
                  </PaginationItem>
                  {renderPaginationItems()}
                  <PaginationItem>
                    <PaginationNext
                      onClick={() =>
                        handlePageChange(Math.min(totalPages, currentPage + 1))
                      }
                      className={
                        currentPage === totalPages
                          ? "pointer-events-none opacity-50"
                          : "cursor-pointer"
                      }
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>

            <div className="text-center mt-2 text-sm text-gray-600">
              Showing page {currentPage} of {totalPages} ({totalCount}{" "}
              total rides)
            </div>
          </>
        )}
    </div>
  );
};
