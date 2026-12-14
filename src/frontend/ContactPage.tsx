import { useState } from "react";
import { LocationMap } from "@/frontend/components/LocationMap";
import { Seo } from "@/components/Seo";
import { Header } from "@/frontend/components/Header";
import { Footer } from "@/frontend/components/Footer";
import { MobileBottomNav } from "@/frontend/components/MobileBottomNav";
import { ChevronBreadcrumb } from "@/frontend/components/ChevronBreadcrumb";
import { useStore } from "@/frontend/context/StoreContext";
import { toast } from "sonner";
import { dealerService } from "@/api/dealerService";
import { ENQUIRY_TYPES } from "@/dealers/enquiry";
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2 } from "lucide-react";

const ContactPage = () => {
  const { company } = useStore();
  const companyName = company?.name || "Eon Technology Pvt. Ltd.";
  const footer = company?.footer_settings;

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    enquiry_type: "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.enquiry_type || !form.subject.trim() || !form.message.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      // Goes to the Customer Enquiries desk (admin → Customer Enquiries, and /support)
      await dealerService.sendQuery({ ...form, page_url: "/contact" });
      toast.success("Your message has been sent to Eon Technology!");
      setSubmitted(true);
      setForm({ name: "", email: "", phone: "", enquiry_type: "", subject: "", message: "" });
    } catch (error) {
      console.error("Contact submit error:", error);
      toast.error("Failed to send message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white pb-16 lg:pb-0 flex flex-col">
      <Seo
        title="Contact Us"
        description={`Talk to ${companyName}: dealer and partner enquiries, project quotations, warranty claims and service support. Visit us at Golchha House, Ganabahal, Kathmandu.`}
      />

      <Header />

      <ChevronBreadcrumb
        items={[
          { label: "Home", to: "/" },
          { label: "Contact Us" },
        ]}
      />

      <main className="flex-1">
        {/* Page Header */}
        <section className="bg-white border-b border-border py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
            <span className="section-pre-title text-[#4338CA] font-black tracking-[0.22em]">
              CONTACT EON TECHNOLOGY
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#C87A24]">
              Get in Touch With Our Team
            </h1>
            <p className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              Reach out for dealer partnerships, bulk hardware quotes, enterprise surveillance architecture, or authorized service support.
            </p>
          </div>
        </section>

        {/* Contact Details + Inquiry Form */}
        <section className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Info Cards */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-5 rounded-2xl bg-white border border-border shadow-xs flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#C87A24] border border-orange-100 flex items-center justify-center shrink-0">
                  <MapPin size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Corporate Office</h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    {company?.address || "Ganabahal, Kathmandu, Nepal"}
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-border shadow-xs flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#C87A24] border border-orange-100 flex items-center justify-center shrink-0">
                  <Phone size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Phone & Sales Desk</h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    {footer?.phone || company?.phone || "9841911857 | 9801492210"}
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-border shadow-xs flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#C87A24] border border-orange-100 flex items-center justify-center shrink-0">
                  <Mail size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Email Inquiries</h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    {footer?.email || company?.email || "info@eontechnology.com"}
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-border shadow-xs flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#C87A24] border border-orange-100 flex items-center justify-center shrink-0">
                  <Clock size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Opening Hours</h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    {footer?.opening_hours_weekday || "Sun - Fri: 10:00 AM - 7:30 PM"}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {footer?.opening_hours_weekend || "Saturday: 11:00 AM - 6:00 PM"}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Inquiry Form */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-border p-6 sm:p-8 shadow-md">
              {submitted ? (
                <div className="py-12 text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
                    <CheckCircle2 size={28} />
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-900">Message Received</h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Thank you for contacting {companyName}. Our channel and support team will respond shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="inline-flex items-center px-6 py-2.5 rounded-xl bg-[#C87A24] hover:bg-[#b56b1b] text-white text-xs font-bold uppercase tracking-wider"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">Send Us a Message</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Fill out the form below and our team will get back to you promptly.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Your name"
                        className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-border text-sm focus:outline-none focus:border-[#C87A24]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="you@company.com"
                        className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-border text-sm focus:outline-none focus:border-[#C87A24]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="enquiry-type" className="block text-xs font-bold text-slate-700 mb-1.5">
                      Enquiry Type *
                    </label>
                    <select
                      id="enquiry-type"
                      required
                      value={form.enquiry_type}
                      onChange={(e) => setForm({ ...form, enquiry_type: e.target.value })}
                      className={`w-full h-11 px-4 rounded-xl bg-slate-50 border border-border text-sm focus:outline-none focus:border-[#C87A24] ${form.enquiry_type ? "text-slate-900" : "text-slate-400"}`}
                    >
                      <option value="" disabled>Select the type of enquiry</option>
                      {ENQUIRY_TYPES.map((t) => (
                        <option key={t.value} value={t.value} className="text-slate-900">{t.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+977 98XXXXXXXX"
                        className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-border text-sm focus:outline-none focus:border-[#C87A24]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Subject *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        placeholder="e.g. Quote for 16-camera CCTV setup"
                        className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-border text-sm focus:outline-none focus:border-[#C87A24]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Message *
                    </label>
                    <textarea
                      rows={5}
                      required
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Tell us about your requirements..."
                      className="w-full p-4 rounded-xl bg-slate-50 border border-border text-sm focus:outline-none focus:border-[#C87A24] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#C87A24] hover:bg-[#b56b1b] text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-all disabled:opacity-50"
                  >
                    <Send size={14} />
                    <span>{submitting ? "Sending..." : "Send Message"}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        <LocationMap />
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
};

export default ContactPage;
