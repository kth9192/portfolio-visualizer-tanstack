"use client"

import React from 'react'
import { Button } from '../ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../ui/dialog'

interface DeletePortfolioDialogProps {
  // 어느 포트폴리오를 지우는지 대화상자에서 다시 보여 준다
  name: string
  children: React.ReactNode
  onDelete: () => void
}

function DeletePortfolioDialog({ name, children, onDelete }: DeletePortfolioDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>포트폴리오 삭제</DialogTitle>
          <DialogDescription>
            「{name}」을(를) 삭제할까요? 저장된 설정과 성과 지표가 함께 삭제되며
            되돌릴 수 없습니다.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="shadow-none border-0">취소</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="destructive" onClick={onDelete}>삭제</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default DeletePortfolioDialog
