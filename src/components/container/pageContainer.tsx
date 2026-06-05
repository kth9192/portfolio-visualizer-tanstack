import React from "react";

interface PageContainerProps {
  children: React.ReactNode;
}

function PageContainer({ children }: PageContainerProps) {
  return (
    <section className="flex flex-col w-full max-w-[1200px] mx-auto gap-6 p-4 md:p-6 lg:p-8">
      {children}
    </section>
  );
}

export default PageContainer;
