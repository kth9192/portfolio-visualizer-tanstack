import React from "react";

interface PageContainerProps {
  children: React.ReactNode;
}

function PageContainer({ children }: PageContainerProps) {
  return (
    <section className="flex flex-col w-full max-w-[1200px] mx-auto gap-6 p-6">
      {children}
    </section>
  );
}

export default PageContainer;
