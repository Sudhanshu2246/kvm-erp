import { FaGraduationCap, FaTrophy } from 'react-icons/fa6';
import { FiMapPin, FiUsers } from 'react-icons/fi';
import { SCHOOL_NAME } from '@/utils/constants';
import { SchoolLogo } from '@/components/ui';

const PORTAL_STATS = [
  { icon: FaGraduationCap, value: '10+', label: 'Teachers' },
  { icon: FiUsers, value: '500+', label: 'Students' },
  { icon: FaTrophy, value: '25+', label: 'Events' },
];

export function LoginHeroPanel() {
  return (
    <div className="flex flex-col justify-between gap-10 lg:min-h-[600px]">
      <div className="space-y-7 pt-2">
        {/* School Coin Medallion & Title */}
        <div className="flex items-center gap-4">
          <SchoolLogo size="lg" className="!h-16 !w-16 shadow-lg" />
          <div className="min-w-0">
            <h1 className="font-heading text-2xl font-bold leading-tight text-[#2b1e13] sm:text-[29px] [text-shadow:0_1px_0_rgba(255,255,255,0.8)]">
              {SCHOOL_NAME}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#5a4c3e] sm:text-[13px]">
              <FiMapPin className="h-3.5 w-3.5 shrink-0 text-[#5a4c3e]" />
              <span>Umari, Near Shree Ram Janki Temple, Kadipur, Sultanpur - 228171</span>
            </p>
          </div>
        </div>

        {/* Welcome Headline Block */}
        <div className="max-w-lg space-y-2.5">
          <div className="flex items-center gap-3">
            <span className="h-px w-11 bg-[#b8aa96]" aria-hidden="true" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#6d5f4f]">
              Welcome To
            </span>
            <span className="h-px w-11 bg-[#b8aa96]" aria-hidden="true" />
          </div>

          <h2 className="font-heading text-4xl font-bold tracking-[-0.5px] leading-[1.08] text-[#291c11] sm:text-[46px] lg:text-[50px] [text-shadow:0_1px_0_rgba(255,255,255,0.85)]">
            Our School Portal
          </h2>

          <p className="font-heading text-base italic text-[#4a3c2e] sm:text-lg [text-shadow:0_1px_0_rgba(255,255,255,0.8)]">
            Empowering Education, Building a Better Tomorrow
          </p>
        </div>
      </div>

      {/* Bottom Floating Stats Capsule */}
      <div className="pt-20 sm:pt-28 lg:pt-36">
        <div className="inline-flex flex-wrap items-center divide-x divide-[#d6c9b4] rounded-[22px] border border-white/80 bg-[#f6efe3]/92 px-3 py-3 shadow-[0_14px_32px_-10px_rgba(48,32,16,0.28),inset_0_1px_0_#ffffff] backdrop-blur-sm">
          {PORTAL_STATS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center gap-2.5 px-4 py-0.5 first:pl-3 last:pr-3"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg text-[#563922]">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="leading-tight">
                  <p className="font-heading text-lg font-bold text-[#2b1e13] tabular-nums">
                    {item.value}
                  </p>
                  <p className="text-[11px] font-medium text-[#6f6152]">
                    {item.label}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
