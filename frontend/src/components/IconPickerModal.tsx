"use client";

import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  X,
  Search,
  ExternalLink,
  Zap,
  Code,
  Database,
  Cloud,
  Globe,
  Server,
  Smartphone,
  Laptop,
  Cpu,
  HardDrive,
  Wifi,
  Shield,
  Lock,
  Key,
  Eye,
  Bell,
  Mail,
  MessageSquare,
  Phone,
  Video,
  Camera,
  Music,
  Film,
  Image,
  Palette,
  Brush,
  Edit,
  PenTool,
  Type,
  FileText,
  Folder,
  Archive,
  Download,
  Upload,
  Share2,
  Link,
  Settings,
  Wrench,
  Hammer,
  Cog,
  Activity,
  BarChart,
  TrendingUp,
  PieChart,
  LineChart,
  Calendar,
  Clock,
  CalendarClock,
  Timer,
  MapPin,
  Navigation,
  Compass,
  Heart,
  Star,
  ThumbsUp,
  Users,
  User,
  UserPlus,
  UserCheck,
  Award,
  Trophy,
  Gift,
  ShoppingCart,
  CreditCard,
  DollarSign,
  CreditCard as CreditCardIcon,
  Building,
  Home,
  Briefcase,
  Book,
  BookOpen,
  GraduationCap,
  School,
  Lightbulb,
  Brain,
  Target,
  Rocket,
  Send,
  Plane,
  Car,
  Bike,
  Truck,
  Bus,
  Train,
  Anchor,
  Ship,
  Anchor as AnchorIcon,
  Layers,
  Grid3x3,
  Layout,
  LayoutDashboard,
  AppWindow,
  Monitor,
  Tablet,
  Watch,
  Battery,
  BatteryCharging,
  Power,
  Plug,
  Usb,
  Bluetooth,
  QrCode,
  Scan,
  Fingerprint,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Headphones,
  Radio,
  Antenna,
  Signal,
  Cast,
  Airplay,
  Gamepad2,
  Puzzle,
  Boxes,
  Package,
  Box,
  Archive as ArchiveIcon,
  Trash2,
  RefreshCw,
  RotateCw,
  RotateCcw,
  Save,
  Copy,
  Clipboard,
  ClipboardCheck,
  Scissors,
  Paperclip,
  Pin,
  Tag,
  Tags,
  Hash,
  AtSign,
  Percent,
  Calculator,
  Divide,
  Plus,
  Minus,
  CheckCircle,
  XCircle,
  AlertCircle,
  AlertTriangle,
  Info,
  HelpCircle,
  Sparkles,
  Wand2,
  Flame,
  Snowflake,
  Droplet,
  Sun,
  Moon,
  CloudRain,
  CloudSnow,
  Wind,
  Tornado,
  Umbrella,
  Thermometer,
} from "lucide-react";

interface IconPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (iconName: string) => void;
  currentIcon?: string;
}

interface IconItem {
  name: string;
  component: React.ReactNode;
}

export default function IconPickerModal({
  open,
  onClose,
  onSelect,
  currentIcon,
}: IconPickerModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [quickApplyValue, setQuickApplyValue] = useState("");
  const modalRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Define icons with their components
  const icons: IconItem[] = [
    { name: "Zap", component: <Zap className="w-6 h-6" /> },
    { name: "Code", component: <Code className="w-6 h-6" /> },
    { name: "Database", component: <Database className="w-6 h-6" /> },
    { name: "Cloud", component: <Cloud className="w-6 h-6" /> },
    { name: "Globe", component: <Globe className="w-6 h-6" /> },
    { name: "Server", component: <Server className="w-6 h-6" /> },
    { name: "Smartphone", component: <Smartphone className="w-6 h-6" /> },
    { name: "Laptop", component: <Laptop className="w-6 h-6" /> },
    { name: "Cpu", component: <Cpu className="w-6 h-6" /> },
    { name: "HardDrive", component: <HardDrive className="w-6 h-6" /> },
    { name: "Wifi", component: <Wifi className="w-6 h-6" /> },
    { name: "Shield", component: <Shield className="w-6 h-6" /> },
    { name: "Lock", component: <Lock className="w-6 h-6" /> },
    { name: "Key", component: <Key className="w-6 h-6" /> },
    { name: "Eye", component: <Eye className="w-6 h-6" /> },
    { name: "Bell", component: <Bell className="w-6 h-6" /> },
    { name: "Mail", component: <Mail className="w-6 h-6" /> },
    { name: "MessageSquare", component: <MessageSquare className="w-6 h-6" /> },
    { name: "Phone", component: <Phone className="w-6 h-6" /> },
    { name: "Video", component: <Video className="w-6 h-6" /> },
    { name: "Camera", component: <Camera className="w-6 h-6" /> },
    { name: "Music", component: <Music className="w-6 h-6" /> },
    { name: "Film", component: <Film className="w-6 h-6" /> },
    { name: "Image", component: <Image className="w-6 h-6" /> },
    { name: "Palette", component: <Palette className="w-6 h-6" /> },
    { name: "Brush", component: <Brush className="w-6 h-6" /> },
    { name: "Edit", component: <Edit className="w-6 h-6" /> },
    { name: "PenTool", component: <PenTool className="w-6 h-6" /> },
    { name: "Type", component: <Type className="w-6 h-6" /> },
    { name: "FileText", component: <FileText className="w-6 h-6" /> },
    { name: "Folder", component: <Folder className="w-6 h-6" /> },
    { name: "Archive", component: <Archive className="w-6 h-6" /> },
    { name: "Download", component: <Download className="w-6 h-6" /> },
    { name: "Upload", component: <Upload className="w-6 h-6" /> },
    { name: "Share2", component: <Share2 className="w-6 h-6" /> },
    { name: "Link", component: <Link className="w-6 h-6" /> },
    { name: "Settings", component: <Settings className="w-6 h-6" /> },
    { name: "Wrench", component: <Wrench className="w-6 h-6" /> },
    { name: "Hammer", component: <Hammer className="w-6 h-6" /> },
    { name: "Cog", component: <Cog className="w-6 h-6" /> },
    { name: "Activity", component: <Activity className="w-6 h-6" /> },
    { name: "BarChart", component: <BarChart className="w-6 h-6" /> },
    { name: "TrendingUp", component: <TrendingUp className="w-6 h-6" /> },
    { name: "PieChart", component: <PieChart className="w-6 h-6" /> },
    { name: "LineChart", component: <LineChart className="w-6 h-6" /> },
    { name: "Calendar", component: <Calendar className="w-6 h-6" /> },
    { name: "Clock", component: <Clock className="w-6 h-6" /> },
    { name: "CalendarClock", component: <CalendarClock className="w-6 h-6" /> },
    { name: "Timer", component: <Timer className="w-6 h-6" /> },
    { name: "MapPin", component: <MapPin className="w-6 h-6" /> },
    { name: "Navigation", component: <Navigation className="w-6 h-6" /> },
    { name: "Compass", component: <Compass className="w-6 h-6" /> },
    { name: "Heart", component: <Heart className="w-6 h-6" /> },
    { name: "Star", component: <Star className="w-6 h-6" /> },
    { name: "ThumbsUp", component: <ThumbsUp className="w-6 h-6" /> },
    { name: "Users", component: <Users className="w-6 h-6" /> },
    { name: "User", component: <User className="w-6 h-6" /> },
    { name: "UserPlus", component: <UserPlus className="w-6 h-6" /> },
    { name: "UserCheck", component: <UserCheck className="w-6 h-6" /> },
    { name: "Award", component: <Award className="w-6 h-6" /> },
    { name: "Trophy", component: <Trophy className="w-6 h-6" /> },
    { name: "Gift", component: <Gift className="w-6 h-6" /> },
    { name: "ShoppingCart", component: <ShoppingCart className="w-6 h-6" /> },
    { name: "CreditCard", component: <CreditCard className="w-6 h-6" /> },
    { name: "DollarSign", component: <DollarSign className="w-6 h-6" /> },
    { name: "Building", component: <Building className="w-6 h-6" /> },
    { name: "Home", component: <Home className="w-6 h-6" /> },
    { name: "Briefcase", component: <Briefcase className="w-6 h-6" /> },
    { name: "Book", component: <Book className="w-6 h-6" /> },
    { name: "BookOpen", component: <BookOpen className="w-6 h-6" /> },
    { name: "GraduationCap", component: <GraduationCap className="w-6 h-6" /> },
    { name: "School", component: <School className="w-6 h-6" /> },
    { name: "Lightbulb", component: <Lightbulb className="w-6 h-6" /> },
    { name: "Brain", component: <Brain className="w-6 h-6" /> },
    { name: "Target", component: <Target className="w-6 h-6" /> },
    { name: "Rocket", component: <Rocket className="w-6 h-6" /> },
    { name: "Send", component: <Send className="w-6 h-6" /> },
    { name: "Plane", component: <Plane className="w-6 h-6" /> },
    { name: "Car", component: <Car className="w-6 h-6" /> },
    { name: "Bike", component: <Bike className="w-6 h-6" /> },
    { name: "Truck", component: <Truck className="w-6 h-6" /> },
    { name: "Bus", component: <Bus className="w-6 h-6" /> },
    { name: "Train", component: <Train className="w-6 h-6" /> },
    { name: "Anchor", component: <Anchor className="w-6 h-6" /> },
    { name: "Ship", component: <Ship className="w-6 h-6" /> },
    { name: "Layers", component: <Layers className="w-6 h-6" /> },
    { name: "Grid3x3", component: <Grid3x3 className="w-6 h-6" /> },
    { name: "Layout", component: <Layout className="w-6 h-6" /> },
    { name: "LayoutDashboard", component: <LayoutDashboard className="w-6 h-6" /> },
    { name: "AppWindow", component: <AppWindow className="w-6 h-6" /> },
    { name: "Monitor", component: <Monitor className="w-6 h-6" /> },
    { name: "Tablet", component: <Tablet className="w-6 h-6" /> },
    { name: "Watch", component: <Watch className="w-6 h-6" /> },
    { name: "Battery", component: <Battery className="w-6 h-6" /> },
    { name: "BatteryCharging", component: <BatteryCharging className="w-6 h-6" /> },
    { name: "Power", component: <Power className="w-6 h-6" /> },
    { name: "Plug", component: <Plug className="w-6 h-6" /> },
    { name: "Usb", component: <Usb className="w-6 h-6" /> },
    { name: "Bluetooth", component: <Bluetooth className="w-6 h-6" /> },
    { name: "QrCode", component: <QrCode className="w-6 h-6" /> },
    { name: "Scan", component: <Scan className="w-6 h-6" /> },
    { name: "Fingerprint", component: <Fingerprint className="w-6 h-6" /> },
    { name: "Mic", component: <Mic className="w-6 h-6" /> },
    { name: "MicOff", component: <MicOff className="w-6 h-6" /> },
    { name: "Volume2", component: <Volume2 className="w-6 h-6" /> },
    { name: "VolumeX", component: <VolumeX className="w-6 h-6" /> },
    { name: "Headphones", component: <Headphones className="w-6 h-6" /> },
    { name: "Radio", component: <Radio className="w-6 h-6" /> },
    { name: "Antenna", component: <Antenna className="w-6 h-6" /> },
    { name: "Signal", component: <Signal className="w-6 h-6" /> },
    { name: "Cast", component: <Cast className="w-6 h-6" /> },
    { name: "Airplay", component: <Airplay className="w-6 h-6" /> },
    { name: "Gamepad2", component: <Gamepad2 className="w-6 h-6" /> },
    { name: "Puzzle", component: <Puzzle className="w-6 h-6" /> },
    { name: "Boxes", component: <Boxes className="w-6 h-6" /> },
    { name: "Package", component: <Package className="w-6 h-6" /> },
    { name: "Box", component: <Box className="w-6 h-6" /> },
    { name: "Trash2", component: <Trash2 className="w-6 h-6" /> },
    { name: "RefreshCw", component: <RefreshCw className="w-6 h-6" /> },
    { name: "RotateCw", component: <RotateCw className="w-6 h-6" /> },
    { name: "RotateCcw", component: <RotateCcw className="w-6 h-6" /> },
    { name: "Save", component: <Save className="w-6 h-6" /> },
    { name: "Copy", component: <Copy className="w-6 h-6" /> },
    { name: "Clipboard", component: <Clipboard className="w-6 h-6" /> },
    { name: "ClipboardCheck", component: <ClipboardCheck className="w-6 h-6" /> },
    { name: "Scissors", component: <Scissors className="w-6 h-6" /> },
    { name: "Paperclip", component: <Paperclip className="w-6 h-6" /> },
    { name: "Pin", component: <Pin className="w-6 h-6" /> },
    { name: "Tag", component: <Tag className="w-6 h-6" /> },
    { name: "Tags", component: <Tags className="w-6 h-6" /> },
    { name: "Hash", component: <Hash className="w-6 h-6" /> },
    { name: "AtSign", component: <AtSign className="w-6 h-6" /> },
    { name: "Percent", component: <Percent className="w-6 h-6" /> },
    { name: "Calculator", component: <Calculator className="w-6 h-6" /> },
    { name: "Divide", component: <Divide className="w-6 h-6" /> },
    { name: "Plus", component: <Plus className="w-6 h-6" /> },
    { name: "Minus", component: <Minus className="w-6 h-6" /> },
    { name: "CheckCircle", component: <CheckCircle className="w-6 h-6" /> },
    { name: "XCircle", component: <XCircle className="w-6 h-6" /> },
    { name: "AlertCircle", component: <AlertCircle className="w-6 h-6" /> },
    { name: "AlertTriangle", component: <AlertTriangle className="w-6 h-6" /> },
    { name: "Info", component: <Info className="w-6 h-6" /> },
    { name: "HelpCircle", component: <HelpCircle className="w-6 h-6" /> },
    { name: "Sparkles", component: <Sparkles className="w-6 h-6" /> },
    { name: "Wand2", component: <Wand2 className="w-6 h-6" /> },
    { name: "Flame", component: <Flame className="w-6 h-6" /> },
    { name: "Snowflake", component: <Snowflake className="w-6 h-6" /> },
    { name: "Droplet", component: <Droplet className="w-6 h-6" /> },
    { name: "Sun", component: <Sun className="w-6 h-6" /> },
    { name: "Moon", component: <Moon className="w-6 h-6" /> },
    { name: "CloudRain", component: <CloudRain className="w-6 h-6" /> },
    { name: "CloudSnow", component: <CloudSnow className="w-6 h-6" /> },
    { name: "Wind", component: <Wind className="w-6 h-6" /> },
    { name: "Tornado", component: <Tornado className="w-6 h-6" /> },
    { name: "Umbrella", component: <Umbrella className="w-6 h-6" /> },
    { name: "Thermometer", component: <Thermometer className="w-6 h-6" /> },
  ];

  // Filter icons based on search query
  const filteredIcons = icons.filter((icon) =>
    icon.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle quick apply
  const handleQuickApply = () => {
    if (quickApplyValue.trim()) {
      onSelect(quickApplyValue.trim());
      setQuickApplyValue("");
      onClose();
    }
  };

  // Handle icon selection
  const handleIconSelect = (iconName: string) => {
    onSelect(iconName);
    onClose();
  };

  // Handle keyboard events
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    if (open) {
      document.addEventListener("keydown", handleEscape);
      // Focus search input when modal opens
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose]);

  // Handle outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] bg-black/50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          ref={modalRef}
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 300, damping: 26 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">
              انتخاب آیکون
            </h3>
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              aria-label="بستن"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Search and Quick Apply */}
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 space-y-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجوی آیکون..."
                className="w-full pr-10 pl-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                dir="rtl"
              />
            </div>

            {/* Quick Apply */}
            <div className="flex gap-2">
              <input
                type="text"
                value={quickApplyValue}
                onChange={(e) => setQuickApplyValue(e.target.value)}
                placeholder="نام آیکون را وارد کنید..."
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleQuickApply();
                  }
                }}
              />
              <button
                onClick={handleQuickApply}
                disabled={!quickApplyValue.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                اعمال
              </button>
            </div>

            {/* External Link */}
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <ExternalLink className="w-4 h-4" />
              <a
                href={`https://lucide.dev/icons/${searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : ""}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                جستجو در کتابخانه آیکون‌های Lucide
              </a>
            </div>
          </div>

          {/* Icons Grid */}
          <div className="flex-1 overflow-y-auto p-6">
            {filteredIcons.length === 0 ? (
              <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                هیچ آیکونی یافت نشد
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-4">
                {filteredIcons.map((icon) => (
                  <button
                    key={icon.name}
                    onClick={() => handleIconSelect(icon.name)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-lg border transition-all hover:scale-105 ${
                      currentIcon === icon.name
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                        : "border-gray-200 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-500 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                    }`}
                    title={icon.name}
                  >
                    <div className="text-gray-700 dark:text-gray-300">
                      {icon.component}
                    </div>
                    <span className="text-xs text-center leading-tight">
                      {icon.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}