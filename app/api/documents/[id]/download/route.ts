import { handleFileDownloadRequest } from '@/lib/file-stream'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params
  return handleFileDownloadRequest(id)
}
